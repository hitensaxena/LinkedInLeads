import { NextResponse } from "next/server";

import { getActorContext } from "@/lib/auth";
import { appendAuditEvent, storeGmailOAuthTokens } from "@/lib/repository";
import {
  exchangeGoogleCodeForTokens,
  fetchGoogleProfile,
  isGoogleConfigured
} from "@/lib/google";

export async function GET(request: Request) {
  const actor = await getActorContext();

  if (!actor) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!isGoogleConfigured()) {
    return NextResponse.redirect(new URL("/?gmail=missing-config", request.url));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    return NextResponse.redirect(new URL(`/?gmail=${encodeURIComponent(error)}`, request.url));
  }

  if (!code || !state) {
    return NextResponse.redirect(new URL("/?gmail=missing-code", request.url));
  }

  try {
    const parsedState = JSON.parse(Buffer.from(state, "base64url").toString("utf8")) as {
      workspaceId: string;
      memberId: string;
    };

    if (
      parsedState.workspaceId !== actor.workspaceId ||
      parsedState.memberId !== actor.memberId
    ) {
      return NextResponse.redirect(new URL("/?gmail=state-mismatch", request.url));
    }

    const tokenResult = await exchangeGoogleCodeForTokens(code);
    const profile = await fetchGoogleProfile(tokenResult.access_token);
    const tokenExpiresAt = new Date(
      Date.now() + tokenResult.expires_in * 1000
    ).toISOString();

    await storeGmailOAuthTokens(actor, {
      email: profile.email,
      scopes: tokenResult.scope.split(" ").filter(Boolean),
      providerAccountId: profile.sub,
      accessToken: tokenResult.access_token,
      refreshToken: tokenResult.refresh_token,
      tokenExpiresAt
    });

    await appendAuditEvent(actor, {
      actorMemberId: actor.memberId,
      eventType: "gmail.oauth_connected",
      detail: `Connected Gmail account ${profile.email}.`
    });

    return NextResponse.redirect(new URL("/?gmail=connected", request.url));
  } catch (callbackError) {
    return NextResponse.redirect(
      new URL(
        `/?gmail=${encodeURIComponent(
          callbackError instanceof Error ? callbackError.message : "oauth-error"
        )}`,
        request.url
      )
    );
  }
}

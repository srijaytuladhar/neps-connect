"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/forms/action-button";
import {
  acceptRequest,
  blockUser,
  followCompany,
  rejectRequest,
  removeConnection,
  sendRequest,
  unblockUser,
  unfollowCompany,
  withdrawRequest,
} from "../actions";
import type { Relationship } from "../rules";

/** The buttons that fit how the viewer stands with this person. */
export function ConnectionActions({
  userId,
  connectionId,
  relationship,
}: {
  userId: string;
  /** Needed to accept or reject an incoming request. */
  connectionId?: string;
  relationship: Relationship;
}) {
  const t = useTranslations("Connections");

  if (relationship === "self" || relationship === "blockedBy") return null;

  if (relationship === "blocked") {
    return (
      <ActionButton variant="outline" action={() => unblockUser({ userId })}>
        {t("unblock")}
      </ActionButton>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {relationship === "none" && (
        <ActionButton variant="default" action={() => sendRequest({ userId })}>
          {t("connect")}
        </ActionButton>
      )}
      {relationship === "outgoing" && (
        <ActionButton variant="outline" action={() => withdrawRequest({ userId })}>
          {t("withdraw")}
        </ActionButton>
      )}
      {relationship === "incoming" && connectionId && (
        <>
          <ActionButton variant="default" action={() => acceptRequest({ connectionId })}>
            {t("accept")}
          </ActionButton>
          <ActionButton variant="outline" action={() => rejectRequest({ connectionId })}>
            {t("reject")}
          </ActionButton>
        </>
      )}
      {relationship === "connected" && (
        <ActionButton
          variant="outline"
          confirmLabel={t("confirmRemove")}
          action={() => removeConnection({ userId })}
        >
          {t("remove")}
        </ActionButton>
      )}
      <ActionButton
        variant="ghost"
        confirmLabel={t("confirmBlock")}
        action={() => blockUser({ userId })}
      >
        {t("block")}
      </ActionButton>
    </div>
  );
}

export function FollowButton({ companyId, following }: { companyId: string; following: boolean }) {
  const t = useTranslations("Connections");
  return following ? (
    <ActionButton variant="outline" action={() => unfollowCompany({ companyId })}>
      {t("unfollow")}
    </ActionButton>
  ) : (
    <ActionButton variant="default" action={() => followCompany({ companyId })}>
      {t("follow")}
    </ActionButton>
  );
}

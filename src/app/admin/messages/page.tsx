"use client";

import { ChatApp } from "@/components/chat/chat-app";

/** Full-screen chat console: every startup's direct thread, all groups, group management and broadcasts. */
export default function Page() {
  return <ChatApp mode="admin" />;
}

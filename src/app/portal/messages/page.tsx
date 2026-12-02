"use client";

import { ChatApp } from "@/components/chat/chat-app";

/** Full-screen chat: the SRIIF thread and the groups SRIIF added this startup to. */
export default function Page() {
  return <ChatApp mode="startup" />;
}

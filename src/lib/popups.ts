import type { Cms, PopupItem } from "./types";

export const POPUP_KINDS = ["Announcement", "Event", "Image", "Video"] as const;
export const POPUP_LISTS = ["Upcoming events", "Past events", "None"] as const;

/** Pop-up list; databases saved before multi pop-ups get their single pop-up converted. */
export function popupsOf(cms: Cms): PopupItem[] {
  if (cms.popups) return cms.popups;
  const p = cms.popup;
  return [{ id: "pp-legacy", show: p.enabled, kind: "Announcement", title: p.title, body: p.body, ctaLabel: p.ctaLabel, ctaHref: p.ctaHref, img: "", video: "", eventId: "", list: "Upcoming events" }];
}

export const blankPopup = (): Omit<PopupItem, "id"> => ({ show: true, kind: "Announcement", title: "", body: "", ctaLabel: "", ctaHref: "", img: "", video: "", eventId: "", list: "Upcoming events" });

"use client";

// Website content manager: pop-up, impact numbers, events and brochures, gallery, testimonials, board, social links.
import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Editor, VideoInput, type Row } from "@/components/cms-editor";
import { GALLERY_CATS } from "@/components/gallery";
import { Badge, Button, Card, cx, Field, PageTitle } from "@/components/ui";
import { seed } from "@/lib/seed";
import { LIMITS as L, SECTION_TEXT, TEXT_PARTS, type TextPart } from "@/lib/section-text";
import { FOCUS_ICON_NAMES, FOCUS_ICONS } from "@/lib/focus-icons";
import { blankPopup, POPUP_KINDS, POPUP_LISTS, popupsOf } from "@/lib/popups";
import { fmtDate, uid, useStore } from "@/lib/store";
import type { Cms, EventCategory } from "@/lib/types";

const TABS = ["Hero slider", "Section text", "Startup showcase", "Equipment", "Section videos", "Pop-up", "Impact numbers", "Events", "Gallery", "Testimonials", "Team", "Focus technologies", "Focus areas", "Board", "Social links"] as const;
const EVENT_CATS: EventCategory[] = ["Demo Day", "Workshop", "Investor Connect", "Meetup", "Hackathon", "Clinic", "Conference", "Programme"];

export default function CmsPage() {
  const { db, update, day } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Hero slider");
  const cms = db.cms;
  type Coll = "kpis" | "events" | "gallery" | "testimonials" | "popups" | "team" | "focusTech" | "focusAreas" | "board" | "slides" | "showcase" | "equipment";
  const save = (coll: Coll, label: string) => (r: Row) => update((d) => {
    if (coll === "equipment") d.cms.equipment ??= structuredClone(seed.cms.equipment ?? []);
    if (coll === "team") d.cms.team ??= structuredClone(seed.cms.team ?? []); if (coll === "popups") d.cms.popups ??= JSON.parse(JSON.stringify(popupsOf(d.cms))); if (coll === "focusTech") d.cms.focusTech ??= structuredClone(seed.cms.focusTech ?? []); if (coll === "focusAreas") d.cms.focusAreas ??= structuredClone(seed.cms.focusAreas ?? []);
    const list = d.cms[coll] as unknown as Row[];
    const i = list.findIndex((x) => x.id === r.id);
    if (i >= 0) list[i] = r; else list.push(r);
  }, `Website: saved ${label}`);
  const del = (coll: Coll, label: string) => (id: string) => update((d) => { if (coll === "equipment") d.cms.equipment ??= structuredClone(seed.cms.equipment ?? []);
    if (coll === "team") d.cms.team ??= structuredClone(seed.cms.team ?? []); if (coll === "popups") d.cms.popups ??= JSON.parse(JSON.stringify(popupsOf(d.cms))); if (coll === "focusTech") d.cms.focusTech ??= structuredClone(seed.cms.focusTech ?? []); if (coll === "focusAreas") d.cms.focusAreas ??= structuredClone(seed.cms.focusAreas ?? []); (d.cms[coll] as unknown as Row[]).splice((d.cms[coll] as unknown as Row[]).findIndex((x) => x.id === id), 1); }, `Website: deleted ${label}`);
  const rows = <K extends Coll>(k: K) => (cms[k] ?? (k === "popups" ? popupsOf(cms) : k === "equipment" || k === "team" || k === "focusTech" || k === "focusAreas" ? seed.cms[k] : []) ?? []) as unknown as Row[];
  const move = (coll: Coll) => (id: string, dir: -1 | 1) => update((d) => {
    if (coll === "equipment") d.cms.equipment ??= structuredClone(seed.cms.equipment ?? []);
    if (coll === "team") d.cms.team ??= structuredClone(seed.cms.team ?? []); if (coll === "popups") d.cms.popups ??= JSON.parse(JSON.stringify(popupsOf(d.cms))); if (coll === "focusTech") d.cms.focusTech ??= structuredClone(seed.cms.focusTech ?? []); if (coll === "focusAreas") d.cms.focusAreas ??= structuredClone(seed.cms.focusAreas ?? []);
    const list = d.cms[coll] as unknown as Row[];
    const i = list.findIndex((x) => x.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
  });
  const shown = (r: Row) => (r.show ? <Badge key="s" tone="green">Shown</Badge> : <Badge key="s">Hidden</Badge>);
  const notListed = db.startups.filter((s) => !cms.showcase.some((x) => x.name === s.name));
  const importStartups = () => update((d) => {
    notListed.forEach((s) => d.cms.showcase.push({ id: uid(), name: s.name, sector: s.sectors[0] ?? "", desc: s.oneLiner, stage: s.stage, year: s.onboardedOn.slice(0, 4), logo: s.logo, website: s.website, show: false }));
  }, `Website: imported ${notListed.length} portal startup(s) to showcase`);

  return (
    <>
      <PageTitle title="Website content" sub="Hero slider, startup showcase, events, gallery and more. Changes publish immediately." action={<Link href="/" target="_blank" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ExternalLink size={16} aria-hidden />View site</Link>} />
      <div className="mb-6 flex flex-wrap gap-x-1 border-b border-slate-200" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("min-h-11 whitespace-nowrap border-b-2 px-4 text-sm", tab === t ? "border-brand font-semibold text-brand" : "border-transparent text-slate-500 hover:text-slate-800")}>{t}</button>)}
      </div>

      {tab === "Hero slider" && (
        <Editor title="Hero slides" rows={rows("slides")} head={["Media", "Slide", "Button", "Status"]} onMove={move("slides")}
          cells={(r) => [r.video ? <Badge key="i" tone="green">Video</Badge> : r.img ? <Image key="i" src={String(r.img)} alt="" width={96} height={54} className="h-14 w-24 rounded object-cover" unoptimized /> : "—", <span key="t"><b>{String(r.title)}</b><span className="block max-w-sm text-xs text-slate-500">{String(r.sub)}</span></span>, <span key="b" className="text-xs">{r.ctaLabel ? `${String(r.ctaLabel)} → ${String(r.ctaHref)}` : "—"}<span className="block text-slate-500">{r.cta2Label === undefined ? "Portal login → /login" : r.cta2Label ? `${String(r.cta2Label)} → ${String(r.cta2Href)}` : "No 2nd button"}</span></span>, shown(r)]}
          fields={[{ key: "eyebrow", label: "Small label above headline", hint: "Leave empty to hide. Default: SRIIF · SRIHER, Chennai", wide: true, max: L.heroEyebrow }, { key: "title", label: "Headline", required: true, wide: true, max: L.heroTitle }, { key: "sub", label: "Sub-text", type: "textarea", max: L.heroSub },
            { key: "ctaLabel", label: "Button 1 label", hint: "Main red button. Empty = no button", max: L.button }, { key: "ctaHref", label: "Button 1 link", hint: "e.g. /apply, /events or https://…" },
            { key: "cta2Label", label: "Button 2 label", hint: "Outline button. Empty = no button", max: L.button }, { key: "cta2Href", label: "Button 2 link", hint: "e.g. /login or https://…" },
            { key: "align", label: "Text position", type: "select", options: ["Left", "Center"] }, { key: "overlay", label: "Colour over the photo", type: "select", options: ["Dark", "Brand", "Light", "None"], hint: "Light uses dark text. None shows the photo as is." }, { key: "img", label: "Background image", type: "image", hint: "Wide photo, JPG under 800 KB. Also used as the video poster." }, { key: "video", label: "Background video (optional)", type: "video", hint: "Upload an MP4/WebM under 50 MB, or paste a link. Plays muted and looped instead of the image." }, { key: "show", label: "Show this slide", type: "checkbox" }]}
          blank={() => ({ id: uid(), eyebrow: "SRIIF · SRIHER, Chennai", title: "", sub: "", ctaLabel: "Apply for incubation", ctaHref: "/apply", cta2Label: "Portal login", cta2Href: "/login", align: "Left", overlay: "Dark", img: "", show: true })} onSave={save("slides", "hero slide")} onDelete={del("slides", "hero slide")} />
      )}
      {tab === "Hero slider" && <p className="mt-3 text-sm text-slate-500">Add as many slides as you like. Each slide shows its video, or its image with a slow zoom. Slides rotate every 6 seconds in this order; visitors can pause them.</p>}

      {tab === "Section videos" && (
        <Card title="Background videos">
          <p className="mb-4 text-sm text-slate-600">Upload an MP4/WebM under 50 MB or paste a link. Videos play muted and looped. Remove it to show the photo.</p>
          <div className="grid gap-4">
            {([["about", "About section (replaces the photo)"], ["programs", "Programs section background"], ["cta", "Final “Ready to turn your idea…” band"]] as const).map(([k, label]) => (
              <Field key={k} label={label}>
                <VideoInput value={cms.media?.[k] ?? ""} placeholder="No video: photo is shown"
                  onChange={(v) => update((d) => { d.cms.media = { ...d.cms.media, [k]: v || undefined }; }, `Website: ${v ? "set" : "removed"} ${k} video`)} />
              </Field>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">Uploads save at once; pasted links save when you leave the box.</p>
        </Card>
      )}

      {tab === "Equipment" && (
        <Editor title="Lab equipment" rows={rows("equipment")} head={["Photo", "Equipment", "Facilities page"]} onMove={move("equipment")}
          cells={(r) => [r.img ? <Image key="i" src={String(r.img)} alt="" width={96} height={64} className="h-14 w-20 rounded object-cover" unoptimized /> : "—", <span key="n"><b>{String(r.name)}</b><span className="block max-w-md text-xs text-slate-500">{String(r.desc)}</span></span>, shown(r)]}
          fields={[{ key: "name", label: "Name", required: true, wide: true }, { key: "desc", label: "Short description", type: "textarea", required: true }, { key: "img", label: "Photo", type: "image", hint: "Photo of the instrument, JPG under 800 KB" }, { key: "show", label: "Show on Facilities page", type: "checkbox" }]}
          blank={() => ({ id: uid(), name: "", desc: "", img: "", show: true })} onSave={save("equipment", "equipment")} onDelete={del("equipment", "equipment")} />
      )}

      {tab === "Startup showcase" && (
        <Editor title="Showcase startups" rows={rows("showcase")} head={["Startup", "Sector", "Website", "Home page"]} onMove={move("showcase")}
          extra={notListed.length > 0 && <Button size="sm" variant="outline" className="min-h-10" onClick={importStartups}>Import {notListed.length} from portal</Button>}
          cells={(r) => [<span key="n"><b>{String(r.name)}</b><span className="block text-xs text-slate-500">{String(r.desc)}</span></span>, String(r.sector), r.website ? <a key="w" className="text-brand underline" href={String(r.website)} target="_blank" rel="noreferrer">{String(r.website).replace(/^https?:\/\//, "")}</a> : <Badge key="w" tone="amber">No website</Badge>,
            <label key="s" className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={!!r.show} onChange={(e) => update((d) => { d.cms.showcase.find((x) => x.id === r.id)!.show = e.target.checked; }, `Website: ${e.target.checked ? "showing" : "hid"} ${String(r.name)}`)} />{r.show ? "Shown" : "Hidden"}</label>]}
          fields={[{ key: "name", label: "Startup name", required: true }, { key: "sector", label: "Sector", required: true }, { key: "stage", label: "Stage" }, { key: "year", label: "Year incubated" }, { key: "desc", label: "One-line description", required: true, wide: true }, { key: "website", label: "Website URL", hint: "Visitors who click the startup open this site", wide: true }, { key: "logo", label: "Logo", type: "image", hint: "Square PNG under 800 KB" }, { key: "show", label: "Show on home page", type: "checkbox" }]}
          blank={() => ({ id: uid(), name: "", sector: "", stage: "", year: "", desc: "", website: "https://", logo: "", show: true })} onSave={save("showcase", "showcase startup")} onDelete={del("showcase", "showcase startup")} />
      )}

      {tab === "Pop-up" && (() => {
        const evs = [...cms.events].sort((a, b) => b.date.localeCompare(a.date));
        const evLabel = Object.fromEntries([["", "— Pick an event —"], ...evs.map((e) => [e.id, `${fmtDate(e.date)} · ${e.title}${e.date < day ? " (past)" : ""}`])]);
        return (<>
          <Editor title="Home page pop-ups" rows={rows("popups")} head={["Type", "Pop-up", "Status"]} onMove={move("popups")}
            cells={(r) => [<Badge key="k" tone="blue">{String(r.kind)}</Badge>, <span key="t"><b>{String(r.title || evLabel[String(r.eventId)] || "(untitled)")}</b><span className="block max-w-md text-xs text-slate-500">{String(r.body)}</span></span>, shown(r)]}
            fields={[
              { key: "kind", label: "Type", type: "select", options: POPUP_KINDS, hint: "Announcement: text + event list. Event: one event, past or upcoming. Image / Video: a poster or clip." },
              { key: "eventId", label: "Event (for type Event)", type: "select", options: Object.keys(evLabel), optionLabels: evLabel },
              { key: "title", label: "Title", hint: "Optional for Event, Image and Video types", wide: true },
              { key: "body", label: "Message", type: "textarea" },
              { key: "ctaLabel", label: "Button label" }, { key: "ctaHref", label: "Button link", hint: "e.g. /apply or https://…; Event type links to the event if empty" },
              { key: "img", label: "Image", type: "image", hint: "Image type: the poster shown. Other types: background photo. JPG/PNG under 800 KB." },
              { key: "video", label: "Video (for type Video)", type: "video" },
              { key: "list", label: "Events list beside it", type: "select", options: POPUP_LISTS, hint: "For Announcement and Event types" },
              { key: "show", label: "Show this pop-up", type: "checkbox" },
            ]}
            blank={() => ({ id: uid(), ...blankPopup() })} onSave={save("popups", "pop-up")} onDelete={del("popups", "pop-up")} />
          <p className="mt-3 text-sm text-slate-500">All pop-ups marked Shown open together on the home page as a slideshow, in this order. Hide them all to switch the pop-up off.</p>
        </>);
      })()}

      {tab === "Impact numbers" && (
        <Editor title="Impact numbers" rows={rows("kpis")} head={["Value", "Label", "Note", "Source"]} onMove={move("kpis")}
          cells={(r) => [<b key="v" className="text-lg">{String(r.auto ? "auto" : r.value)}</b>, String(r.label), String(r.note), r.auto ? <Badge key="a" tone="blue">Live: upcoming events</Badge> : <Badge key="m">Manual</Badge>]}
          fields={[{ key: "value", label: "Value (e.g. ₹15 Cr, 25+)", required: true, hint: "Ignored for live numbers", max: L.kpiValue }, { key: "label", label: "Label", required: true, max: L.kpiLabel }, { key: "note", label: "Note", wide: true, max: L.kpiNote }]}
          blank={() => ({ id: uid(), label: "", value: "", note: "" })} onSave={save("kpis", "impact number")} onDelete={del("kpis", "impact number")} />
      )}
      {tab === "Impact numbers" && <p className="mt-3 text-sm text-slate-500">The home page shows 8 cards around the network: the first 7 manual numbers in this order (use the arrows to reorder), then the live upcoming-events count. Extra numbers are kept but not shown; if there are fewer than 7, default numbers fill the gaps. Edit the heading above the cards in <b>Section text</b>.</p>}

      {tab === "Events" && (
        <Editor title="Events" rows={[...rows("events")].sort((a, b) => String(b.date).localeCompare(String(a.date)))} head={["Date", "Event", "Category", "Brochure"]}
          cells={(r) => [fmtDate(String(r.date)), <span key="t"><b>{String(r.title)}</b><span className="block text-xs text-slate-500">{String(r.place)}</span></span>, String(r.category), r.brochure ? <Badge key="b" tone="green">PDF uploaded</Badge> : <Badge key="b">Generated</Badge>]}
          fields={[
            { key: "title", label: "Title", required: true, wide: true }, { key: "date", label: "Date", type: "date", required: true }, { key: "time", label: "Time", required: true },
            { key: "place", label: "Venue", required: true }, { key: "category", label: "Category", type: "select", options: EVENT_CATS },
            { key: "summary", label: "One-line summary", required: true, wide: true }, { key: "details", label: "Details", type: "textarea" },
            { key: "registerUrl", label: "Registration link", hint: "Google Form or page URL; leave empty for no Register button", wide: true },
            { key: "brochure", label: "Event brochure (PDF)", type: "pdf" },
          ]}
          blank={() => ({ id: uid(), title: "", date: "", time: "10:00–13:00", place: "SRIIF Event Hall", category: "Workshop", summary: "", details: "", registerUrl: "" })}
          onSave={save("events", "event")} onDelete={del("events", "event")} />
      )}

      {tab === "Gallery" && (
        <Editor title="Gallery items" rows={rows("gallery")} head={["Photo", "Title", "Category", "Date"]}
          cells={(r) => [<Image key="i" src={String(r.img)} alt="" width={72} height={48} className="h-12 w-18 rounded object-cover" unoptimized />, String(r.title), String(r.category), fmtDate(String(r.date))]}
          fields={[{ key: "title", label: "Title", required: true }, { key: "category", label: "Category", type: "select", options: GALLERY_CATS }, { key: "date", label: "Date", type: "date", required: true }, { key: "link", label: "Press link (optional)" }, { key: "caption", label: "Caption", wide: true }, { key: "img", label: "Photo", type: "image" }]}
          blank={() => ({ id: uid(), title: "", category: "Workshops", date: "", caption: "", link: "", img: "" })} onSave={save("gallery", "gallery item")} onDelete={del("gallery", "gallery item")} />
      )}

      {tab === "Testimonials" && (
        <Editor title="Testimonials" rows={rows("testimonials")} head={["From", "Type", "Highlight", "Quote"]}
          cells={(r) => [<span key="n"><b>{String(r.name)}</b><span className="block text-xs text-slate-500">{String(r.role)}, {String(r.org)}</span></span>, String(r.kind), String(r.stat), <span key="q" className="line-clamp-2 max-w-md">{String(r.quote)}</span>]}
          fields={[{ key: "name", label: "Name", required: true }, { key: "kind", label: "Type", type: "select", options: ["Founder", "Partner"] }, { key: "role", label: "Role" }, { key: "org", label: "Startup / organisation", required: true }, { key: "stat", label: "Highlight (e.g. ₹4 Cr raised)" }, { key: "quote", label: "Quote", type: "textarea", required: true }]}
          blank={() => ({ id: uid(), name: "", kind: "Founder", role: "", org: "", stat: "", quote: "" })} onSave={save("testimonials", "testimonial")} onDelete={del("testimonials", "testimonial")} />
      )}

      {tab === "Team" && (
        <Editor title="Team members (About → Team, home page)" rows={rows("team")} head={["Name", "Role", "Description"]}
          cells={(r) => [String(r.name), String(r.role), String(r.bio)]}
          fields={[{ key: "name", label: "Name", required: true, max: L.personName, hint: "Include the title, e.g. Dr. / Mr. / Ms." }, { key: "role", label: "Role", required: true, max: L.personRole, hint: "Shown in the coloured badge" }, { key: "bio", label: "Short description", type: "textarea", max: L.personBio }, { key: "img", label: "Photo", type: "image", hint: "Square head-and-shoulders photo, JPG/PNG under 800 KB. Empty shows initials." }]}
          blank={() => ({ id: uid(), name: "", role: "", bio: "", img: "" })} onMove={move("team")} onSave={save("team", "team member")} onDelete={del("team", "team member")} />
      )}

      {(tab === "Focus technologies" || tab === "Focus areas") && (() => {
        const k = tab === "Focus technologies" ? "focusTech" : "focusAreas";
        return (
          <Editor key={k} title={`${tab} (About page)`} rows={rows(k)} head={["Icon", "Label"]} onMove={move(k)}
            cells={(r) => { const I = FOCUS_ICONS[String(r.icon)]; return [I ? <I key="i" size={22} className="text-brand" aria-hidden /> : "—", String(r.label)]; }}
            fields={[{ key: "label", label: "Label", required: true, max: 28 }, { key: "icon", label: "Icon", type: "icon", hint: "Pick the icon that best matches the label" }]}
            blank={() => ({ id: uid(), label: "", icon: FOCUS_ICON_NAMES[0] })} onSave={save(k, "focus item")} onDelete={del(k, "focus item")} />
        );
      })()}

      {tab === "Board" && (
        <Editor title="Board members" rows={rows("board")} head={["Name", "Role", "Bio"]}
          cells={(r) => [String(r.name), String(r.role), String(r.bio)]}
          fields={[{ key: "name", label: "Name", required: true, max: L.personName }, { key: "role", label: "Role", required: true, max: L.personRole }, { key: "bio", label: "Short bio", type: "textarea", max: L.personBio }, { key: "img", label: "Photo", type: "image" }]}
          blank={() => ({ id: uid(), name: "", role: "", bio: "", img: "" })} onSave={save("board", "board member")} onDelete={del("board", "board member")} />
      )}

      {tab === "Social links" && <SocialEditor />}
      {tab === "Section text" && <SectionTextEditor />}
    </>
  );
}

function SocialEditor() {
  const { db, update } = useStore();
  const [s, setS] = useState<Cms["social"]>(db.cms.social);
  const [saved, setSaved] = useState(false);
  const label = { linkedin: "LinkedIn", x: "X (Twitter)", instagram: "Instagram", youtube: "YouTube" } as const;
  return (
    <Card title="Official social media links">
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); update((d) => { d.cms.social = s; }, "Website: updated social links"); setSaved(true); }}>
        {(Object.keys(label) as (keyof typeof label)[]).map((k) => <Field key={k} label={label[k]} hint="Full URL, e.g. https://…"><input className="field" type="url" value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></Field>)}
        <div className="flex items-center gap-3 sm:col-span-2"><Button type="submit">Save</Button>{saved && <span className="text-sm text-emerald-700" role="status">Saved. Footer and Contact page badges now link here.</span>}</div>
      </form>
    </Card>
  );
}

const PART_LABEL: Record<TextPart, string> = { label: "Small label", title: "Heading", mark: "Highlighted word(s)", after: "Text after highlight", sub: "Intro line" };

/** Headings and intro lines of the public site sections. Empty boxes use the default text. */
function SectionTextEditor() {
  const { db, update } = useStore();
  const [id, setId] = useState(SECTION_TEXT[0].id);
  const def = SECTION_TEXT.find((x) => x.id === id)!;
  const parts = TEXT_PARTS.filter((p) => def[p] !== undefined || (p === "mark" && def.title));
  const initial = () => Object.fromEntries(parts.map((p) => [p, db.cms.text?.[`${id}.${p}`] ?? ""])) as Record<TextPart, string>;
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState("");
  const pick = (next: string) => { setId(next); setMsg(""); setV(Object.fromEntries(TEXT_PARTS.map((p) => [p, db.cms.text?.[`${next}.${p}`] ?? ""])) as Record<TextPart, string>); };
  const shown = (p: TextPart) => v[p]?.trim() || def[p] || "";
  return (
    <Card title="Section headings and intro text">
      <p className="mb-4 text-sm text-slate-600">Change the small label, heading and intro line of each website section. Leave a box empty to use the default (shown in grey). Limits keep the heading on its design.</p>
      <Field label="Section"><select className="field" value={id} onChange={(e) => pick(e.target.value)}>{SECTION_TEXT.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        update((d) => { const t = { ...(d.cms.text ?? {}) }; parts.forEach((p) => { const x = v[p]?.trim(); if (x) t[`${id}.${p}`] = x.slice(0, L[p]); else delete t[`${id}.${p}`]; }); d.cms.text = t; }, `Website: updated ${def.name} heading`);
        setMsg("Saved. The website shows the new text now.");
      }}>
        {parts.map((p) => (
          <Field key={p} label={PART_LABEL[p]} className={p === "sub" || p === "title" ? "sm:col-span-2" : undefined} hint={`${(v[p] ?? "").length} / ${L[p]} characters${p === "mark" ? " · shown with the pink highlight after the heading" : ""}`}>
            {p === "sub"
              ? <textarea className="field min-h-20" maxLength={L[p]} placeholder={def[p] ?? ""} value={v[p] ?? ""} onChange={(e) => setV({ ...v, [p]: e.target.value })} />
              : <input className="field" maxLength={L[p]} placeholder={def[p] ?? ""} value={v[p] ?? ""} onChange={(e) => setV({ ...v, [p]: e.target.value })} />}
          </Field>
        ))}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2" aria-label="Preview">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">{shown("label")}</p>
          <p className="display mt-2 break-words text-2xl text-brand-dark">{shown("title")}{shown("mark") && <> <span className="mark">{shown("mark")}</span></>}{shown("after") && <> {shown("after")}</>}</p>
          {shown("sub") && <p className="mt-2 text-sm text-slate-600">{shown("sub")}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit">Save</Button>
          <Button type="button" variant="outline" onClick={() => { setV(Object.fromEntries(parts.map((p) => [p, ""])) as Record<TextPart, string>); setMsg(""); }}>Use defaults</Button>
          {msg && <span className="text-sm text-emerald-700" role="status">{msg}</span>}
        </div>
      </form>
    </Card>
  );
}

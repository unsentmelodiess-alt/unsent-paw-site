import { JournalChrome } from "@/components/JournalChrome";
import { SoundPawMotif } from "@/components/SoundPawMotif";
import { ArrowRight, Headphones, Leaf } from "lucide-react";
import { Link } from "wouter";
import { useEffect, useState } from "react";
import { stories } from "@/data/stories";
import { getStories } from "@/lib/content";
import { setPageMeta } from "@/lib/seo";
import { siteConfig } from "@/config/site";
import { CommunityStoryDialog } from "@/components/CommunityStoryDialog";
import { getApprovedCommunityStories, submitCommunityStory, type CommunityStory } from "@/lib/content";

const communityStoryTypeLabels: Record<CommunityStory["storyType"], string> = { loss: "Loss and remembrance", rescue: "Rescue", adoption: "Adoption and a new beginning", recovery: "Recovery and healing", life_together: "Life together", other: "Community story" };
const communityStoryNextSteps: Record<CommunityStory["storyType"], { label: string; href: string }> = {
  loss: { label: "Read the pet-loss support guide", href: "/journal/how-to-cope-with-the-loss-of-a-pet" },
  rescue: { label: "Read a gentle settling-in guide", href: "/journal/how-to-help-a-dog-settle-in-the-evening" },
  adoption: { label: "Read a gentle settling-in guide", href: "/journal/how-to-help-a-dog-settle-in-the-evening" },
  recovery: { label: "Read how to support a grieving pet", href: "/journal/how-to-help-a-grieving-pet-after-another-pet-dies" },
  life_together: { label: "Read how to make a memory box", href: "/journal/how-to-make-a-memory-box-for-your-pet" },
  other: { label: "Read a gentle support guide", href: "/journal/how-to-cope-with-the-loss-of-a-pet" },
};
const communityStoryFilters: Array<{ value: CommunityStory["storyType"] | "all"; label: string }> = [
  { value: "all", label: "All stories" },
  { value: "loss", label: "Loss and remembrance" },
  { value: "rescue", label: "Rescue" },
  { value: "adoption", label: "Adoption" },
  { value: "recovery", label: "Recovery" },
  { value: "life_together", label: "Life together" },
  { value: "other", label: "Other" },
];

export default function Stories() {
  const [items, setItems] = useState(stories);
  const [communityStories, setCommunityStories] = useState<CommunityStory[]>([]);
  const [communityStoryFilter, setCommunityStoryFilter] = useState<CommunityStory["storyType"] | "all">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  useEffect(() => {
    void getStories().then(setItems);
    void getApprovedCommunityStories().then(setCommunityStories);
    setPageMeta({
      title: "Stories & Listening | Unsent Melodies",
      description: "Read quiet pet remembrance, rescue, adoption, and recovery stories, or share your own story for gentle review before publication.",
      path: "/stories",
    });
  }, []);
  const visibleCommunityStories = communityStoryFilter === "all" ? communityStories : communityStories.filter((story) => story.storyType === communityStoryFilter);
  return (
    <JournalChrome>
      <main>
        <section className="relative overflow-hidden bg-[#e9e3d6] py-20 sm:py-28 dark:bg-[#202620]">
          <div className="absolute -right-20 top-10 size-80 rounded-full border border-[#75836D]/25" />
          <div className="container relative max-w-6xl">
            <p className="eyebrow"><Leaf className="size-3" />Stories & listening</p>
            <h1 className="mt-5 max-w-4xl font-display text-6xl leading-[.92] tracking-[-.06em] sm:text-8xl">Small stories,<br /><em className="font-normal text-[#75836D]">kept close.</em></h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-[#625a4f] dark:text-[#cfc8bc]">Quiet reflections for the bonds that shape a home. Read a story, find a song, and take only the next gentle step.</p><button onClick={() => setDialogOpen(true)} className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#75836D] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#5e6d57]">Share their story <ArrowRight className="size-4" /></button>
            <SoundPawMotif className="mt-9 w-40 text-[#75836D]" />
          </div>
        </section>

        <section className="container max-w-6xl py-20">
          <div className="grid gap-6 lg:grid-cols-2">
            {items.map((story, index) => (
              <article key={story.slug} className={`overflow-hidden rounded-[2rem] border border-[#ded5c7] bg-white shadow-[0_14px_36px_rgba(71,57,38,.06)] dark:border-white/10 dark:bg-[#242b24] ${index === 1 ? "lg:translate-y-10" : ""}`}>
                <img src={story.image} alt="" className="h-64 w-full object-cover" />
                <div className="p-7 sm:p-9">
                  <p className="eyebrow"><Headphones className="size-3" />{story.eyebrow}</p>
                  <h2 className="mt-5 font-display text-4xl leading-tight tracking-[-.05em]">{story.title}</h2>
                  <p className="mt-5 text-base leading-7 text-[#625a4f] dark:text-[#cfc8bc]">{story.dek}</p>
                  <p className="mt-5 text-sm leading-7 text-[#71685c] dark:text-[#cfc8bc]">{story.body[0]}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link href={`/stories/${story.slug}`} className="inline-flex items-center gap-2 rounded-full bg-[#75836D] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#5e6d57]">Read story <ArrowRight className="size-4" /></Link>
                    <a href={`${story.trackHref}${story.trackHref.includes("?") ? "&" : "?"}utm_source=website&utm_medium=stories_index&utm_campaign=story_reading`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#8a7a69] px-5 py-3 text-xs font-bold text-[#4f483e] transition hover:bg-[#f1ede5] dark:border-white/25 dark:text-[#f5f0e8] dark:hover:bg-white/10">{story.trackLabel}</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {communityStories.length > 0 && <section className="mt-24"><p className="eyebrow"><Leaf className="size-3" />From the community</p><h2 className="mt-4 font-display text-5xl tracking-[-.05em]">Stories shared with permission.</h2><p className="mt-4 max-w-2xl leading-7 text-[#625e53] dark:text-[#cfc8bc]">These stories were sent by pet people and reviewed before publication. Read gently, and remember that every life is more than a single page.</p><div className="mt-8 flex flex-wrap gap-2" aria-label="Filter community stories">{communityStoryFilters.map((filter) => <button key={filter.value} type="button" onClick={() => setCommunityStoryFilter(filter.value)} aria-pressed={communityStoryFilter === filter.value} className={`rounded-full border px-4 py-2 text-xs font-bold transition ${communityStoryFilter === filter.value ? "border-[#75836D] bg-[#75836D] text-white" : "border-[#cfc5b4] text-[#5e6d57] hover:bg-[#ece6da] dark:border-white/20 dark:text-[#d8e0d2] dark:hover:bg-white/10"}`}>{filter.label}</button>)}</div>{visibleCommunityStories.length > 0 ? <div className="mt-10 grid gap-5 lg:grid-cols-2">{visibleCommunityStories.map((story) => { const nextStep = communityStoryNextSteps[story.storyType]; return <article key={story.id} className="rounded-[1.8rem] border border-[#ded5c7] bg-[#f5efe4] p-7 dark:border-white/10 dark:bg-white/5"><p className="text-[.64rem] font-bold uppercase tracking-[.18em] text-[#75836D]">{communityStoryTypeLabels[story.storyType]} · in memory of {story.petName}</p><h3 className="mt-4 font-display text-3xl leading-tight">{story.title}</h3><p className="mt-4 whitespace-pre-line text-base leading-7 text-[#625a4f] dark:text-[#d3cdc2]">{story.storyBody}</p><p className="mt-6 text-xs font-bold uppercase tracking-[.15em] text-[#8a7a69]">Shared by {story.authorDisplay}</p><div className="mt-7 border-t border-[#d9d0c0] pt-6 dark:border-white/10"><p className="text-[.64rem] font-bold uppercase tracking-[.18em] text-[#75836D]">A gentle next step</p><div className="mt-4 flex flex-wrap gap-3"><Link href={nextStep.href} className="inline-flex items-center gap-2 text-xs font-bold text-[#5e6d57]">{nextStep.label} <ArrowRight className="size-4" /></Link><a href="/#listen" className="inline-flex items-center gap-2 text-xs font-bold text-[#5e6d57]">Listen for a while <ArrowRight className="size-4" /></a><Link href="/#memory-wall" className="inline-flex items-center gap-2 text-xs font-bold text-[#5e6d57]">Leave a memory <ArrowRight className="size-4" /></Link></div></div></article>; })}</div> : <p className="mt-10 rounded-2xl border border-[#ded5c7] bg-[#f5efe4] p-5 text-sm text-[#625a4f] dark:border-white/10 dark:bg-white/5 dark:text-[#cfc8bc]">No approved stories in this category yet. You can share the first one.</p>}</section>}
          <div className="mt-24 rounded-[1.8rem] bg-[#302d27] p-8 text-[#f5f0e8] sm:p-12">
            <p className="eyebrow text-[#b7c7ae]"><Leaf className="size-3" />Continue gently</p>
            <h2 className="mt-4 max-w-2xl font-display text-4xl leading-tight tracking-[-.05em] sm:text-5xl">Find a note for the day you are having.</h2>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/journal" className="inline-flex items-center gap-2 rounded-full bg-[#e5b17c] px-5 py-3 text-xs font-bold text-[#302a23]">Visit the Journal <ArrowRight className="size-4" /></Link>
              <Link href="/#memory-wall" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-xs font-bold text-white">Leave a memory <ArrowRight className="size-4" /></Link><Link href="/pet-loss-support" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-xs font-bold text-white">Visit the support hub <ArrowRight className="size-4" /></Link>
            </div>
          </div>
        </section>
      </main>
      <CommunityStoryDialog open={dialogOpen} onOpenChange={setDialogOpen} onSubmit={async (story) => submitCommunityStory(story)} />
    </JournalChrome>
  );
}

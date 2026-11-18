import { useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, ShoppingBag, Sparkles } from "lucide-react";
import { JournalChrome } from "@/components/JournalChrome";
import { getProducts, getSocialLinks, type Product, type SocialLink } from "@/lib/content";
import { setPageMeta } from "@/lib/seo";

const storePlatforms = new Set(["etsy", "gumroad"]);

export default function Shop() {
  const [products, setProducts] = useState<Product[]>([]);
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPageMeta({
      title: "The Shop | Unsent Melodies",
      description: "Thoughtful digital keepsakes and gentle tools for remembering, reflecting, and caring for pets.",
      path: "/shop",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "The Shop | Unsent Melodies",
        description: "Thoughtful digital keepsakes and gentle tools for remembering, reflecting, and caring for pets.",
        url: "https://www.unsentmelodies.com/shop",
      },
    });
    void Promise.all([getProducts(), getSocialLinks()]).then(([nextProducts, nextLinks]) => {
      setProducts(nextProducts);
      setLinks(nextLinks);
      setLoading(false);
    });
  }, []);

  const storeLinks = links.filter((link) => storePlatforms.has(link.platform.toLowerCase()));

  return (
    <JournalChrome>
      <main>
        <section className="bg-[#e9e3d6] py-20 dark:bg-[#202620] sm:py-28">
          <div className="container max-w-5xl">
            <p className="eyebrow"><ShoppingBag className="size-3" />The quiet shop</p>
            <h1 className="mt-5 max-w-4xl font-display text-6xl leading-[.94] tracking-[-.06em] sm:text-8xl">Small tools for tender days.</h1>
            <p className="mt-7 max-w-2xl text-xl leading-8 text-[#625a4f] dark:text-[#cfc8bc]">Thoughtful digital resources for remembrance, reflection, and the practical parts of caring for a beloved animal. Choose the place that feels easiest to you.</p>
          </div>
        </section>

        <section className="container max-w-5xl py-16 sm:py-24" aria-labelledby="products-heading">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div><p className="eyebrow"><Sparkles className="size-3" />Digital products</p><h2 id="products-heading" className="mt-3 font-display text-5xl tracking-[-.05em]">Begin where you are.</h2></div>
            <p className="max-w-sm text-sm leading-6 text-[#71695d] dark:text-[#bcb5a9]">Instant downloads made to be used gently, at your own pace.</p>
          </div>
          <a href="/shop/pet-loss-support-bundle" className="mt-10 flex flex-wrap items-center justify-between gap-5 rounded-[1.7rem] bg-[#dce5d7] p-6 text-[#384136] transition hover:-translate-y-0.5 dark:bg-[#2e3c2e] dark:text-[#e7eee3] sm:p-7"><span><span className="block text-[.63rem] font-bold uppercase tracking-[.18em] text-[#5e6d57]">A gentler place to begin</span><span className="mt-2 block font-display text-3xl tracking-[-.04em]">Explore the Pet Loss Support Bundle</span><span className="mt-2 block max-w-2xl text-sm leading-6 opacity-80">Four digital resources for practical support, reflection, farewell letters, and small moments of comfort.</span></span><span className="inline-flex items-center gap-2 rounded-full bg-[#75836D] px-5 py-3 text-xs font-bold text-white">See the collection <ArrowUpRight className="size-4" /></span></a>
          {loading ? <p className="mt-10 rounded-3xl bg-[#f1ece3] p-8 text-sm dark:bg-white/5">Loading the shop…</p> : <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {products.map((product) => <article key={product.slug} className="flex flex-col rounded-[2rem] border border-[#d9d0c0] bg-[#fbf8f1] p-7 shadow-[0_16px_50px_rgba(70,61,49,.06)] dark:border-white/10 dark:bg-white/5 sm:p-9">
              <div className="flex items-start justify-between gap-4"><p className="eyebrow">{product.platform} · instant download</p></div>
              <h3 className="mt-8 max-w-lg font-display text-4xl leading-tight tracking-[-.04em]">{product.title}</h3>
              <p className="mt-4 text-lg leading-8 text-[#625a4f] dark:text-[#cfc8bc]">{product.subtitle}</p>
              <p className="mt-5 text-sm leading-7 text-[#71695d] dark:text-[#bcb5a9]">{product.description}</p>
              <div className="mt-8 flex flex-wrap gap-3">{product.etsyUrl && <a href={product.etsyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#75836D] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#5e6d57]">Buy on Etsy <ArrowUpRight className="size-4" /></a>}{product.gumroadUrl && <a href={product.gumroadUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#75836D] px-5 py-3 text-sm font-bold text-[#5e6d57] transition hover:bg-[#75836D] hover:text-white dark:text-[#c9d8c0]">Buy on Gumroad <ArrowUpRight className="size-4" /></a>}{!product.etsyUrl && !product.gumroadUrl && product.productUrl && <a href={product.productUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#75836D] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#5e6d57]">View product <ArrowUpRight className="size-4" /></a>}</div>
            </article>)}
          </div>}
        </section>

        <section className="bg-[#302d27] py-16 text-[#ede8dc] sm:py-20" aria-labelledby="stores-heading">
          <div className="container max-w-5xl"><p className="text-[.63rem] font-bold uppercase tracking-[.18em] text-[#b7c7ae]">Find us elsewhere</p><h2 id="stores-heading" className="mt-3 font-display text-5xl tracking-[-.05em]">Choose your storefront.</h2><div className="mt-9 grid gap-4 sm:grid-cols-2">{storeLinks.map((link) => <a key={link.platform} href={link.url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between rounded-2xl border border-white/15 bg-white/5 p-5 transition hover:border-[#b7c7ae]/60 hover:bg-white/10"><span><span className="block text-lg font-semibold">{link.label}</span><span className="mt-1 block text-sm text-[#bdb6aa]">Browse the Unsent Melodies collection</span></span><ExternalLink className="size-5 text-[#b7c7ae] transition group-hover:translate-x-1" /></a>)}</div></div>
        </section>
      </main>
    </JournalChrome>
  );
}

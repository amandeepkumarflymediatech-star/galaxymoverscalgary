import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLdScripts from '@/components/JsonLdScripts';
import PageRenderer from '@/components/PageRenderer';
import {
  buildNextMetadata,
  enrichBlogPostPage,
  getAllStaticSlugs,
  getPageBySlug,
} from '@/lib/pages';

interface DynamicPageProps {
  params: Promise<{
    slug: string[];
  }>;
}

export const dynamicParams = true;
export const revalidate = 60;

export async function generateStaticParams() {
  const slugs = await getAllStaticSlugs();
  return slugs.map((slug) => ({
    slug: [slug],
  }));
}

export async function generateMetadata({ params }: DynamicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug.join('/'));
  if (!page) return {};
  return buildNextMetadata(page);
}

export default async function DynamicPage({ params }: DynamicPageProps) {
  const { slug } = await params;
  const rawPage = await getPageBySlug(slug.join('/'));
  if (!rawPage) notFound();
  const page = enrichBlogPostPage(rawPage);

  return (
    <>
      <JsonLdScripts items={page.seo.jsonLd} />
      <PageRenderer page={page} />
    </>
  );
}

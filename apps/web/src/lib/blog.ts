import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const directory = path.join(process.cwd(), "content/blog");

export type PostFaq = {
  question: string;
  answer: string;
};

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updatedAt?: string;
  author: string;
  category: string;
  readTime: string;
  featured?: boolean;
  draft?: boolean;
  faq?: PostFaq[];
  content: string;
};

export async function getPost(slug: string): Promise<Post | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const { data, content } = matter(
      await fs.readFile(path.join(directory, `${slug}.mdx`), "utf8"),
    );
    if (data.draft === true) return null;
    return { ...data, slug, content } as Post;
  } catch {
    return null;
  }
}

export async function getPosts(): Promise<Post[]> {
  const files = await fs.readdir(directory).catch(() => [] as string[]);
  const posts = await Promise.all(
    files
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => getPost(file.slice(0, -4))),
  );
  return posts
    .filter((post): post is Post => post !== null)
    .sort((a, b) => {
      if (Boolean(a.featured) !== Boolean(b.featured)) {
        return a.featured ? -1 : 1;
      }
      return b.date.localeCompare(a.date);
    });
}

export function headingId(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

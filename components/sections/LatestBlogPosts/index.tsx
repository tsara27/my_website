import Post from "../../../types/post";
import Link from "next/link";

type Props = {
  posts: Post[];
};

// Parsed and formatted as a UTC calendar day, so it is the same in every timezone
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function LatestBlogPosts({ posts }: Props) {
  if (!posts) {
    return <div />;
  }

  const latestPosts = posts.map((post) => {
    const postedOn = post.date.slice(0, 10);

    return (
      <li key={post.slug} className="border-b border-light-gray">
        <article className="group relative flex flex-col md:flex-row md:items-baseline gap-y-2 md:gap-x-10 py-8 md:py-10 font-sans">
          <time
            dateTime={postedOn}
            className="font-regular text-base text-dove-gray md:w-32 shrink-0"
          >
            {dateFormatter.format(new Date(postedOn))}
          </time>
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-gray text-2xl md:text-3xl tracking-tighter transition-colors duration-500 ease-out group-hover:text-faded-red">
              {/* The ::after overlay makes the whole row clickable */}
              <Link
                href={`/blog/${post.slug}`}
                className="after:absolute after:inset-0"
              >
                {post.title}
              </Link>
            </h3>
            <p className="font-regular font-light text-lg text-dove-gray mt-3 max-w-2xl line-clamp-2">
              {post.excerpt}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="xs:hidden md:block text-2xl text-faded-red transition-transform duration-500 ease-out motion-safe:group-hover:translate-x-2"
          >
            →
          </span>
        </article>
      </li>
    );
  });

  return (
    <section aria-labelledby="latest-posts-heading" className="latest-blog-post bg-hint-of-red">
      <div className="sm:container mx-auto px-8 py-14 md:py-20">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 pb-8 md:pb-10 border-b border-light-gray">
          <h2 id="latest-posts-heading" className="font-display text-gray xs:text-3xl sm:text-4xl md:text-5xl">
            Latest Blog Posts
          </h2>
          <Link
            href="/blog"
            className="text-faded-red hover:text-dove-gray underline decoration-transparent hover:decoration-current underline-offset-4 transition-colors duration-500 ease-out font-display text-lg"
          >
            View all posts
          </Link>
        </div>
        <ul>{latestPosts}</ul>
      </div>
    </section>
  );
}

export default LatestBlogPosts;

import Post from "../../../types/post";
import Link from "next/link";

type Props = {
  posts: Post[];
};

function LatestBlogPosts({ posts }: Props) {
  if (!posts) {
    return <div />;
  }

  const latetPosts = posts.map((post, index) => {
    return (
      <article
        className="flex flex-col font-sans xs:py-3 sm:py-6 md:py-8 px-8 md:basis-1/2 lg:basis-1/3"
        key={index}
      >
        <h3 className="font-display text-gray text-2xl xs:mb-4 sm:mb-6 md:mb-10 tracking-tighter xs:mt-8 sm:mt-14 md:mt-16 hover:text-dove-gray">
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </h3>
        <p className="font-regular font-light text-lg text-dove-gray sm:pb-5 md:h-66 lg:h-64 md:mt-6">{post.excerpt}</p>
        <div aria-hidden="true" className="border-b border-light-gray xs:hidden sm:block mt-6"></div>
        <Link
          href={`/blog/${post.slug}`}
          className="text-faded-red hover:text-dove-gray hover:underline font-display text-lg pt-7"
        >
          Read more<span className="sr-only"> about {post.title}</span>
        </Link>
      </article>
    );
  });

  return (
    <section aria-labelledby="latest-posts-heading" className="latest-blog-post flex flex-col bg-hint-of-red">
      <div className="sm:container xs:py-10 sm:py-0 md:pb-10 mx-auto">
        <h2 id="latest-posts-heading" className="font-display text-gray xs:text-3xl sm:text-4xl md:text-5xl mb-2 xs:mt-4 sm:mt-12 md:mt-20 pl-8">
          Latest Blog Posts
        </h2>
        <div className="sm:container mx-auto flex flex-row flex-wrap  ">
          {latetPosts}
        </div>
      </div>
    </section>
  );
}

export default LatestBlogPosts;

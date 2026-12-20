import Image from "next/image";
import ResumeType from "../../../types/resume";

type Props = {
  resume: ResumeType;
};

function ResumeHeader({ resume }: Props) {
  return (
    <section className="sm:container mx-auto flex xs:flex-col-reverse md:flex-row md:items-center justify-between gap-x-16 px-8 xs:pt-4 xs:pb-12 md:pt-12 md:pb-20 print:flex-row print:items-center print:p-0 print:pb-6">
      <div className="md:w-3/5 print:w-3/4">
        <h1 className="font-display text-gray xs:text-4xl sm:text-5xl lg:text-6xl tracking-tighter mb-4 print:text-4xl">
          {resume.name}
        </h1>
        <p className="font-display text-dove-gray xs:text-lg sm:text-xl mb-8 print:text-base print:mb-4">
          {resume.roles.join(" / ")}
        </p>
        <div className="border-l-4 border-candy-pink pl-6">
          <h2 className="sr-only">About Me</h2>
          <p className="font-regular text-dove-gray text-lg max-w-2xl print:text-sm">
            {resume.about}
          </p>
        </div>
        <h2 className="sr-only">Contact</h2>
        <ul className="font-regular text-dove-gray flex flex-wrap gap-x-8 gap-y-3 mt-8 print:text-xs print:gap-x-5 print:mt-4">
          <li>{resume.location}</li>
          {resume.links.map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                className="underline decoration-candy-pink underline-offset-4 hover:text-black"
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <Image
        src="/assets/images/tsara_.png"
        loading="eager"
        width={340}
        height={376}
        alt="Illustrated portrait of Tsara Fatma"
        className="h-auto xs:w-44 md:w-72 lg:w-[340px] xs:mb-8 md:mb-0 print:w-32 print:mb-0"
      />
    </section>
  );
}

export default ResumeHeader;

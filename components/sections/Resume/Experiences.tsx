import { ResumeExperience } from "../../../types/resume";

type Props = {
  experiences: ResumeExperience[];
};

function Experiences({ experiences }: Props) {
  return (
    <section aria-labelledby="experience-heading">
      <h2
        id="experience-heading"
        className="font-display text-gray xs:text-3xl sm:text-4xl md:text-5xl mb-10 print:text-2xl print:mb-4"
      >
        Experience
      </h2>
      {experiences.map((experience) => (
        <article
          key={experience.company}
          className="border-t border-light-gray py-8 print:py-4"
        >
          <div className="flex xs:flex-col sm:flex-row sm:items-baseline sm:justify-between gap-x-6 print:break-after-avoid">
            <h3 className="font-display text-gray text-2xl tracking-tighter print:text-lg">
              {experience.company}
            </h3>
            <p className="font-regular font-semibold text-md text-dove-gray shrink-0 print:text-xs">
              {experience.period} ({experience.location})
            </p>
          </div>
          <p className="font-regular font-semibold text-gray text-lg mt-1 print:text-sm">
            {experience.role}
          </p>
          {experience.highlights.length > 1 ? (
            <ul className="font-regular text-dove-gray text-lg list-disc marker:text-candy-pink pl-5 mt-5 space-y-3 print:text-xs print:mt-2 print:space-y-1">
              {experience.highlights.map((highlight) => (
                <li key={highlight} className="pl-1 print:break-inside-avoid">
                  {highlight}
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-regular text-dove-gray text-lg mt-5 print:text-xs print:mt-2">
              {experience.highlights[0]}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}

export default Experiences;

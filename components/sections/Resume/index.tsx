import ResumeType from "../../../types/resume";
import Experiences from "./Experiences";
import ResumeHeader from "./ResumeHeader";
import SkillList from "./SkillList";

type Props = {
  resume: ResumeType;
};

function Resume({ resume }: Props) {
  return (
    <>
      <ResumeHeader resume={resume} />
      <div className="bg-hint-of-red print:bg-white">
        <div className="sm:container mx-auto grid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-x-20 gap-y-12 px-8 xs:py-12 md:py-20 print:grid-cols-[minmax(0,5fr)_minmax(0,2fr)] print:gap-x-8 print:p-0">
          <Experiences experiences={resume.experiences} />
          <div className="flex flex-col gap-y-12 print:gap-y-6">
            <SkillList
              id="skills-heading"
              title="Strongest Skills"
              items={resume.skills}
            />
            <SkillList
              id="tools-heading"
              title="Development Tools"
              items={resume.tools}
            />
          </div>
        </div>
      </div>
      {/* Print only the resume itself, without the site navigation and footer */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 14mm;
          }
          header:has(> nav),
          footer.footer,
          .skip-link {
            display: none;
          }
        }
      `}</style>
    </>
  );
}

export default Resume;

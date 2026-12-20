import BlogLayout from "../components/layout/BlogLayout";
import Resume from "../components/sections/Resume";
import ResumeJSON from "../data/resume.json";

const ResumePage = () => {
  return (
    <BlogLayout
      title="Resume - Tsara Fatma"
      description="Resume of Tsara Fatma Larasati S, Software Engineer, AI Engineer and Ruby on Rails Engineer"
    >
      <Resume resume={ResumeJSON} />
    </BlogLayout>
  );
};

export default ResumePage;

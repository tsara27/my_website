export type ResumeLink = {
  label: string;
  url: string;
};

export type ResumeExperience = {
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
};

type ResumeType = {
  name: string;
  roles: string[];
  about: string;
  location: string;
  links: ResumeLink[];
  experiences: ResumeExperience[];
  skills: string[];
  tools: string[];
};

export default ResumeType;

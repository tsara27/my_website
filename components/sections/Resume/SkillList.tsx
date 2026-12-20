type Props = {
  id: string;
  title: string;
  items: string[];
};

function SkillList({ id, title, items }: Props) {
  return (
    <section aria-labelledby={id}>
      <h2
        id={id}
        className="font-display text-gray text-3xl mb-6 print:text-xl print:mb-3"
      >
        {title}
      </h2>
      <ul className="font-regular text-gray flex flex-wrap gap-3 print:text-xs print:gap-2">
        {items.map((item) => (
          <li
            key={item}
            className="border border-light-gray bg-white px-4 py-2 print:px-2 print:py-1"
          >
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default SkillList;

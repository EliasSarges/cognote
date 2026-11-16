import { Breadcrumbs, Link, Stack } from "@mui/material";

interface EditorHeaderProps {
  slug: string;
}

export const EditorHeader = ({ slug }: EditorHeaderProps) => {
  console.log({ slug });

  const items = [
    { href: ".NET", label: ".NET" },
    { href: "Async", label: "Async" },
    { href: "task-vs-value", label: "Task vs Value" },
  ];

  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        borderBottom: 1,
        borderColor: "divider",
        p: 2,
      }}
    >
      <Breadcrumbs>
        {items.map((item, index) => (
          <Link
            underline="hover"
            href={item.href}
            key={index}
            sx={{
              color: index === items.length - 1 ? "text.primary" : "inherit",
            }}
          >
            {item.label}
          </Link>
        ))}
      </Breadcrumbs>
    </Stack>
  );
};

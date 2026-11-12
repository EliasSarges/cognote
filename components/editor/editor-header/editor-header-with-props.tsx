import { EditorHeader } from "./editor-header";

export interface EditorHeaderWithPropsProps {
  params: Promise<{ slug: string }>;
}
export default async function EditorHeaderWithProps({
  params,
}: EditorHeaderWithPropsProps) {
  const { slug } = await params;

  return <EditorHeader slug={slug} />;
}

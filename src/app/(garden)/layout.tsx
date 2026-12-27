import { Stage } from "@/components/Stage";

/** The garden lives here, so moving between pages never reloads the world. */
export default function GardenLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Stage />
      {children}
    </>
  );
}

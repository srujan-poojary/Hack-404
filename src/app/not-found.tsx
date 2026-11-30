import NotFoundGateway from "@/components/NotFoundGateway";

export const metadata = {
  title: "404 // Sector Out of Bounds",
  description: "Construct Error 404: The requested coordinate does not exist.",
};

export default function NotFound() {
  return <NotFoundGateway />;
}

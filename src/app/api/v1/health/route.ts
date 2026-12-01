export async function GET() {
  return Response.json(
    { status: "ok", service: "values-web", commerce: "disabled" },
    { headers: { "Cache-Control": "no-store" } },
  );
}

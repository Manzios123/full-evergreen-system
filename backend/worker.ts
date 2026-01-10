export default {
  fetch(request: Request) {
    return new Response(
      JSON.stringify({
        status: "ok",
        service: "evergreen-backend",
        phase: 0
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  }
};

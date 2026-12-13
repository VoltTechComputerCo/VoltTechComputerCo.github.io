// Keep direct links aligned with the Services navigation item.
export function onRequestGet({request}) {
  return Response.redirect(new URL('/#services', request.url), 302);
}

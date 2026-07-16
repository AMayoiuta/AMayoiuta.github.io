addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request))
})

async function handleRequest(request) {
  const url = new URL(request.url)
  const path = url.pathname

  if (path.startsWith('/portfolio/thefourthmirror/')) {
    const targetUrl = 'https://thefourthmirror.pages.dev' + path.replace('/portfolio/thefourthmirror', '')
    const response = await fetch(targetUrl, {
      headers: {
        'X-Forwarded-Host': request.headers.get('host'),
        'X-Original-URL': request.url
      }
    })
    return new Response(response.body, {
      status: response.status,
      headers: new Headers(response.headers)
    })
  }

  return fetch(request)
}

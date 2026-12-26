export default async function handler(req, res) {
  const code = String(req.query.code || '')
  if (req.method !== 'GET' || !/^([0-9]{8}|[0-9]{12,14})$/.test(code))
    return res.status(400).end()
  const fields =
    'product_name_de,product_name,brands,nutriments,quantity,serving_size,serving_quantity'
  try {
    const response = await fetch(
      'https://world.openfoodfacts.org/api/v2/product/' +
        code +
        '.json?fields=' +
        fields,
      {
        headers: {
          'User-Agent':
            'Portion/1.0 (https://' +
            process.env.VERCEL_PROJECT_PRODUCTION_URL +
            ')',
          'Accept-Language': 'de',
        },
        signal: AbortSignal.timeout(8500),
      },
    )
    if (response.status === 404) return res.status(404).json({ status: 0 })
    if (!response.ok) throw Error()
    const info = await response.json()
    res.setHeader(
      'Cache-Control',
      'public, s-maxage=86400, stale-while-revalidate=3600',
    )
    return res.json(info)
  } catch {
    return res.status(502).json({ status: 0 })
  }
}

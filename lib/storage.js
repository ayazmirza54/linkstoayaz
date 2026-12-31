// Neon SQL over HTTP. Keep binary data out of inbox listings.
async function query(query, params = []) {
  const connection = process.env.INBOX_DATABASE_URL
  const {hostname} = new URL(connection)
  if (!hostname.endsWith('.neon.tech')) throw Error('Invalid database host')
  const response = await fetch('https://' + hostname + '/sql', {
    method: 'POST', redirect: 'error', cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'Neon-Connection-String': connection,
      'Neon-Raw-Text-Output': 'true',
      'Neon-Array-Mode': 'true'
    },
    body: JSON.stringify({query, params}),
    signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) throw Error('Database request failed')
  return (await response.json()).rows
}

export async function save(row, bytes) {
  await query(`INSERT INTO inbox_items(id,item,image)
    VALUES($1,$2::jsonb,decode($3,'base64')) ON CONFLICT(id) DO NOTHING`,
    [row.id, JSON.stringify(row), bytes?.toString('base64') ?? null])
}

export async function page(cursor) {
  const rows = await query(`SELECT seq,item FROM inbox_items
    WHERE ($1::bigint IS NULL OR seq < $1::bigint)
    ORDER BY seq DESC LIMIT 25`, [/^[0-9]{1,18}$/.test(cursor) ? cursor : null])
  return {
    items: rows.slice(0,24).map(row => JSON.parse(row[1])),
    cursor: rows.length > 24 ? rows[23][0] : null
  }
}

export async function photo(id) {
  const rows = await query("SELECT encode(image,'base64') FROM inbox_items WHERE id=$1", [id])
  return rows[0]?.[0] ? Buffer.from(rows[0][0], 'base64') : null
}

export async function remove(id) {
  await query('DELETE FROM inbox_items WHERE id=$1', [id])
}

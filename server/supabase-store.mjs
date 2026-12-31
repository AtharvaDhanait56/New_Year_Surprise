import { createHash } from 'node:crypto'

export function createSupabaseStore(env = process.env) {
  const url = (env.SUPABASE_URL || '').replace(/\/$/,'')
  const key = env.SUPABASE_SECRET_KEY || ''
  const bucket = env.SUPABASE_BUCKET || 'surprise-photos'
  if (!url && !key) return null
  if (!url || !key) throw new Error('Set both SUPABASE_URL and SUPABASE_SECRET_KEY')
  const headers = { apikey:key }
  async function request(endpoint, options = {}) {
    const response = await fetch(url + endpoint, {
      ...options, headers:{...headers,...options.headers}
    })
    if (!response.ok) throw new Error('Supabase request failed ('+response.status+'): '+(await response.text()).slice(0,400))
    return response
  }
  const table = '/rest/v1/studio_documents'
  async function get(id) {
    const response = await request(table+'?id=eq.'+encodeURIComponent(id)+'&select=payload')
    const rows = await response.json()
    return rows[0]?.payload ?? null
  }
  async function put(id,payload) {
    await request(table+'?on_conflict=id',{
      method:'POST', headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify({id,payload})
    })
  }
  async function remove(id) {
    await request(table+'?id=eq.'+encodeURIComponent(id),{method:'DELETE'})
  }
  async function upload(bytes,type='image/jpeg') {
    const extensions = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}
    const extension = extensions[type]
    if (!extension) throw new Error('Unsupported image type')
    const name = createHash('sha256').update(bytes).digest('hex')+'.'+extension
    const object = '/storage/v1/object/'+encodeURIComponent(bucket)+'/'+name
    await request(object,{
      method:'POST', headers:{'Content-Type':type,'x-upsert':'true','Cache-Control':'max-age=31536000'},
      body:bytes
    })
    return url+'/storage/v1/object/public/'+encodeURIComponent(bucket)+'/'+name
  }
  async function migratePhotos(value) {
    if (!value || typeof value !== 'object') return value
    if (Array.isArray(value)) {
      const result = []
      for (const item of value) result.push(await migratePhotos(item))
      return result
    }
    const result = {...value}
    if (typeof result.src === 'string') {
      const match = result.src.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/)
      if (match) result.src = await upload(Buffer.from(match[2],'base64'),match[1])
    }
    for (const [key,item] of Object.entries(result)) {
      if (item && typeof item === 'object') result[key] = await migratePhotos(item)
    }
    return result
  }
  return {get,put,remove,upload,migratePhotos}
}

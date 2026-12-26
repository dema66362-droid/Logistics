// Unpack the authenticated AtmoTrade release on the hosting provider.
// Only the files explicitly listed below may be written to the build output.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createDecipheriv, createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
const pathList = ['server/server.cjs',
  ...['atmo.css','atmo.js','favicon.svg','index.html','manifest.webmanifest'].map(n=>'server/static/'+n)]
const secret = process.env.ATMO_RELEASE_KEY_093
if (!secret || !/^[a-f0-9]{64}$/.test(secret)) throw Error('Missing ATMO_RELEASE_KEY_093 in build environment')
const file = Buffer.concat([await readFile('AtmoTrade.release'),await readFile('AtmoTrade.1.release')])
const cipher = createDecipheriv('aes-256-gcm',Buffer.from(secret,'hex'),file.subarray(0,12))
cipher.setAAD(Buffer.from('AtmoTrade-0.9.3'))
cipher.setAuthTag(file.subarray(12,28))
const archive = Buffer.concat([cipher.update(file.subarray(28)),cipher.final()])
const files = JSON.parse(gunzipSync(archive,{maxOutputLength:4000000}).toString('utf8'))
for(const name of pathList) {
  const dest = join('dist',name)
  const data = Buffer.from(files[name].blob,'base64')
  if (createHash('sha256').update(data).digest('hex')!==files[name].sha256) throw Error('Invalid asset: '+name)
  await mkdir(dirname(dest),{recursive:true})
  await writeFile(dest,data)
}
console.log('AtmoTrade 0.9.3: verified '+pathList.length+' files')


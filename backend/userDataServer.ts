import path from 'node:path'
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { normalizePath, type Plugin } from 'vite'
import { modelProfilesSchema, type ModelProfiles } from '../src/lib/modelProfileData'

interface UserData {
  version: 1
  revision: number
  paths: unknown[]
  settings: Record<string, string>
  modelProfiles?: ModelProfiles
}

class DataError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function valid(value: unknown): value is UserData {
  return object(value) && value.version === 1 && Number.isSafeInteger(value.revision)
    && Array.isArray(value.paths) && object(value.settings)
    && Object.values(value.settings).every(item => typeof item === 'string')
    && (value.modelProfiles === undefined || modelProfilesSchema.safeParse(value.modelProfiles).success)
}

async function read(dir: string): Promise<UserData | null> {
  let contents: string
  try {
    contents = await readFile(path.join(dir, 'studytool.json'), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
  let value: unknown
  try { value = JSON.parse(contents) } catch { /* Report without exposing file contents. */ }
  if (!valid(value) || value.revision < 1) throw new DataError(422, '数据文件格式或版本无法识别')
  return value
}

async function write(dir: string, payload: unknown) {
  if (!object(payload) || !valid(payload.data) || payload.data.revision !== payload.expectedRevision
    || payload.data.revision < 0 || payload.data.revision >= Number.MAX_SAFE_INTEGER) {
    throw new DataError(400, '用户数据版本或格式无效')
  }
  const { data } = payload
  // Share the native writer's lock and revision check, including across processes.
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const lock = path.join(dir, '.studytool-write-lock')
  try {
    await mkdir(lock, { mode: 0o700 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new DataError(409, '数据目录正被写入。若关闭所有 StudyTool 后依然出现此提示，请移除数据目录中的 .studytool-write-lock')
    }
    throw error
  }
  const pending = path.join(dir, `.studytool-${randomUUID()}.tmp`)
  try {
    if (((await read(dir))?.revision ?? 0) !== data.revision) {
      throw new DataError(409, '数据文件已被其他窗口修改，请重新打开应用')
    }
    const revision = data.revision + 1
    const file = await open(pending, 'wx', 0o600)
    try {
      await file.writeFile(JSON.stringify({ ...data, revision }, null, 2) + '\n')
      await file.sync()
    } finally {
      await file.close()
    }
    await rename(pending, path.join(dir, 'studytool.json'))
    return revision
  } finally {
    try { await rm(pending, { force: true }) } finally { await rm(lock, { recursive: true }) }
  }
}

function localRequest(req: IncomingMessage) {
  const address = req.socket.remoteAddress?.replace(/^::ffff:/, '')
  if (!(address === '::1' || address?.startsWith('127.'))) return false
  const host = req.headers.host
  if (!host || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return false
  const origin = req.headers.origin
  return (!origin || origin === 'http://' + host || origin === 'https://' + host)
    && req.headers['x-studytool-storage'] === '1'
    && (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin')
}

async function serve(dir: string, req: IncomingMessage, res: ServerResponse, openFile: boolean) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (!localRequest(req)) throw new DataError(403, '仅本机 StudyTool 可以访问数据目录')
    if (openFile) {
      if (req.method !== 'POST') throw new DataError(405, '请求方法无效')
      const file = path.join(dir, 'studytool.json')
      try {
        if (process.platform === 'darwin') await promisify(execFile)('/usr/bin/open', ['-t', file])
        else if (process.platform === 'win32') {
          // Notepad stays open for the editing session. Only wait for launch.
          const child = execFile('notepad.exe', [file])
          await new Promise<void>((resolve, reject) => child.once('spawn', resolve).once('error', reject))
        } else await promisify(execFile)('xdg-open', [file])
      } catch { throw new DataError(500, '无法打开配置文件，请在数据目录中打开 studytool.json') }
      res.end('null')
      return
    }
    if (req.method === 'GET') {
      res.end(JSON.stringify(await read(dir)))
      return
    }
    if (req.method !== 'PUT') throw new DataError(405, '请求方法无效')
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new DataError(415, '需要 JSON 格式')
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(chunk)
    let payload: unknown
    try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
    catch { throw new DataError(400, '请求内容不是有效 JSON') }
    res.end(JSON.stringify(await write(dir, payload)))
  } catch (error) {
    res.statusCode = error instanceof DataError ? error.status : 500
    res.end(JSON.stringify({ error: error instanceof DataError ? error.message : '无法访问 StudyTool 数据目录，请检查文件权限和剩余空间' }))
  }
}

export function userDataServer(root: string): Plugin {
  const dir = path.normalize(process.env.STUDYTOOL_DATA_DIR ?? path.join(root, 'data'))
  if (!path.isAbsolute(dir)) throw new Error('STUDYTOOL_DATA_DIR 必须是绝对路径')
  const inDirectory = (file: string, parent: string) => {
    const relative = path.relative(parent, file)
    return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
  }
  if (inDirectory(root, dir) || ['public', 'dist'].some(sub => inDirectory(dir, path.join(root, sub)))) {
    throw new Error('请选择独立的数据目录，避开项目根目录和静态发布目录')
  }
  // These are glob patterns in Vite. A bracket in a folder name must stay literal.
  const dataDirs = [path.join(root, 'data'), dir]
  const checkAsset = (file: string) => {
    if (dataDirs.some(folder => inDirectory(file, folder)) || path.basename(file).toLowerCase() === 'studytool.json') {
      throw new Error('用户数据文件不能作为应用资源导入')
    }
  }
  const denied = dataDirs.map(d =>
    normalizePath(d).replace(/[\\*?\[\]{}()!+@]/g, '\\$&') + '/**')
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const route = req.url?.split('?')[0]
    if (route === '/__studytool/user-data' || route === '/__studytool/open-config') void serve(dir, req, res, route === '/__studytool/open-config')
    else next()
  }
  return {
    name: 'studytool-local-data',
    enforce: 'pre',
    load(id) {
      const file = id.split('?')[0]
      if (path.isAbsolute(file)) checkAsset(file)
    },
    // HTML and CSS can reference assets without importing a Rollup module.
    generateBundle(_, bundle) {
      for (const entry of Object.values(bundle)) {
        if (entry.type === 'asset') {
          for (const source of entry.originalFileNames) checkAsset(path.resolve(root, source))
        }
      }
    },
    config: () => ({ build: { assetsInlineLimit(file) { checkAsset(file); return undefined } }, server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/studytool.json', ...denied] },
      watch: { ignored: denied },
    } }),
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

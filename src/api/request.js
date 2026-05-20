const SUCCESS_CODE = 0

async function request(url, options = {}) {
  const res = await fetch(url, options)

  let json
  try {
    json = await res.json()
  } catch (e) {
    throw new Error(`服务器响应解析失败 (HTTP ${res.status})`)
  }

  if (json.code !== SUCCESS_CODE) {
    const err = new Error(json.message || '请求失败')
    err.code = json.code
    throw err
  }
  return json.data
}

export function get(url) {
  return request(url)
}

export function post(url, body) {
  return request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function put(url, body) {
  return request(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function del(url) {
  return request(url, { method: 'DELETE' })
}

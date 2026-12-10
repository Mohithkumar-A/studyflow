const axios   = require('axios')
const { CookieJar } = require('tough-cookie')
const { wrapper } = require('axios-cookiejar-support')
const cheerio = require('cheerio')
const logger  = require('../utils/logger')

const BASE = () => process.env.ECAMPUS_BASE_URL

function isSessionExpired(responseUrl = '', html = '') {
  return (
    html.includes('name="rollno"') ||
    html.includes('Student Login') ||
    html.includes('Invalid Credentials') ||
    responseUrl.includes('Login')
  )
}

async function login(username, password) {
  const jar    = new CookieJar()
  const client = wrapper(axios.create({
    jar,
    withCredentials: true,
    maxRedirects: 10,
    timeout: 30000,
    headers: {
      'User-Agent':      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0',
      'Accept':          'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Connection':      'keep-alive',
    },
  }))

  const loginUrl = `${BASE()}/studzone`
  logger.info('[SCRAPER] Fetching login page', { url: loginUrl })
  const getResp = await client.get(loginUrl)
  const $       = cheerio.load(getResp.data)
  const token   = $('input[name="__RequestVerificationToken"]').val()

  const params = new URLSearchParams()
  params.append('rollno',   username.toUpperCase().trim())
  params.append('password', password)
  params.append('chkterms', 'on')
  if (token) params.append('__RequestVerificationToken', token)

  logger.info('[SCRAPER] Posting login', { username: username.toUpperCase().trim() })
  const postResp = await client.post(loginUrl, params.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Referer':      loginUrl,
      'Origin':       BASE(),
    },
  })

  const finalUrl  = postResp.request?.res?.responseUrl || ''
  const finalHtml = postResp.data || ''

  if (
    finalHtml.includes('name="rollno"') ||
    finalHtml.includes('Invalid Credentials') ||
    finalHtml.includes('Invalid Roll') ||
    finalHtml.includes('The rollno field is required')
  ) {
    throw new Error('Login failed — invalid credentials')
  }

  const cookies       = await jar.getCookies(BASE())
  const sessionCookie = cookies.find(c => c.key.toLowerCase().includes('session'))

  logger.info('[SCRAPER] Login success', { finalUrl, cookieCount: cookies.length })

  return {
    client,
    jar,
    sessionCookie: sessionCookie ? sessionCookie.value : 'jar-managed',
    cookieString:  cookies.map(c => `${c.key}=${c.value}`).join('; '),
  }
}

module.exports = { login, isSessionExpired }

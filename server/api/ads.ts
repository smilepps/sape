import { defineEventHandler, getHeaders, getQuery } from 'h3'
import { $fetch } from 'ofetch'

export default defineEventHandler(async (event) => {
  const headers = getHeaders(event)
  const query = getQuery(event)
  const host = headers.host ? headers.host.split(':')[0] : ''
  const userCode = query.user_code as string || ''
  const siteId = query.site_id as string || ''
  const maxLinks = query.max_links as string || '2'
  const provider = query.provider as string || 'sape'

  // --- Sape (через sape-bridge.php) ---
  if (provider === 'sape') {
    const sapeUrl = `http://php-fpm:9000/sape-bridge.php?user_code=${encodeURIComponent(userCode)}&site_id=${encodeURIComponent(siteId)}&max_links=${encodeURIComponent(maxLinks)}`
    try {
      const html = await $fetch(sapeUrl, { responseType: 'text' })
      return { html, ok: true, provider: 'sape' }
    } catch (err) {
      return { html: '', ok: false, error: String(err), provider: 'sape' }
    }
  }

  // --- Otras сети возвращают конфигурацию для клиентского рендеринга ---
  const config = {
    provider,
    enabled: true,
    siteId,
    userCode,
    maxLinks,
    host,
  }

  if (provider === 'adsense') {
    return {
      ...config,
      adsense: {
        enabled: true,
        publisherId: process.env.ADSENSE_PUBLISHER_ID || '',
      },
    }
  }

  if (provider === 'admanager') {
    return {
      ...config,
      adManager: {
        enabled: true,
        networkCode: process.env.AD_MANAGER_NETWORK_CODE || '',
      },
    }
  }

  if (provider === 'rsya') {
    return {
      ...config,
      rsya: {
        enabled: true,
        siteId: process.env.RSYA_SITE_ID || '',
      },
    }
  }

  if (provider === 'vk') {
    return {
      ...config,
      vk: {
        enabled: true,
        pixelId: process.env.VK_PIXEL_ID || '',
      },
    }
  }

  if (provider === 'direct') {
    return {
      ...config,
      direct: {
        enabled: true,
        advertiser: process.env.DIRECT_ADVERTISER || '',
        destination: process.env.DIRECT_DESTINATION || '',
        targetBlank: process.env.DIRECT_TARGET_BLANK !== 'false',
      },
    }
  }

  if (provider === 'native') {
    return {
      ...config,
      native: {
        enabled: true,
        advertiser: process.env.NATIVE_ADVERTISER || '',
        destination: process.env.NATIVE_DESTINATION || '',
        imageUrl: process.env.NATIVE_IMAGE_URL || '',
        title: process.env.NATIVE_TITLE || '',
        description: process.env.NATIVE_DESCRIPTION || '',
        ctaText: process.env.NATIVE_CTA_TEXT || 'Перейти',
        targetBlank: process.env.NATIVE_TARGET_BLANK !== 'false',
      },
    }
  }

  return { html: '', ok: false, error: `Unknown provider: ${provider}`, provider }
})

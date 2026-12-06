export type LayoutKey = "bio" | "default" | "site-avto-blog-ru" | "site-bio-com" | "site-bio-localhost" | "site-building-supplies-com" | "site-cloud-hosting-com" | "site-dwsads-localhost" | "site-home-repair-com" | "site-localhost" | "site-nedvizhimost-gid-ru" | "site-puti-putevki-ru" | "site-real-estate-rent-com" | "site-remont-kvartir-ru" | "site-stroy-materialy-ru" | "site-travel-guide-com" | "site-web-hosting-ru" | "site-web-smile-ru" | "site-xn-htbkafun0adjt5i-xn-p1ai"
declare module 'nitropack' {
  interface NitroRouteConfig {
    appLayout?: LayoutKey | false
  }
  interface NitroRouteRules {
    appLayout?: LayoutKey | false
  }
}
declare module 'nitropack/types' {
  interface NitroRouteConfig {
    appLayout?: LayoutKey | false
  }
  interface NitroRouteRules {
    appLayout?: LayoutKey | false
  }
}
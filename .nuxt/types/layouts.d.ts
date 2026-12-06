import type { ComputedRef, MaybeRef } from 'vue'

type ComponentProps<T> = T extends new(...args: any) => { $props: infer P } ? NonNullable<P>
  : T extends (props: infer P, ...args: any) => any ? P
  : {}

declare module 'nuxt/app' {
  interface NuxtLayouts {
    bio: ComponentProps<typeof import("C:/ml/sape/layouts/bio.vue").default>,
    default: ComponentProps<typeof import("C:/ml/sape/layouts/default.vue").default>,
    "site-avto-blog-ru": ComponentProps<typeof import("C:/ml/sape/layouts/site-avto-blog-ru.vue").default>,
    "site-bio-com": ComponentProps<typeof import("C:/ml/sape/layouts/site-bio-com.vue").default>,
    "site-bio-localhost": ComponentProps<typeof import("C:/ml/sape/layouts/site-bio-localhost.vue").default>,
    "site-building-supplies-com": ComponentProps<typeof import("C:/ml/sape/layouts/site-building-supplies-com.vue").default>,
    "site-cloud-hosting-com": ComponentProps<typeof import("C:/ml/sape/layouts/site-cloud-hosting-com.vue").default>,
    "site-dwsads-localhost": ComponentProps<typeof import("C:/ml/sape/layouts/site-dwsads-localhost.vue").default>,
    "site-home-repair-com": ComponentProps<typeof import("C:/ml/sape/layouts/site-home-repair-com.vue").default>,
    "site-localhost": ComponentProps<typeof import("C:/ml/sape/layouts/site-localhost.vue").default>,
    "site-nedvizhimost-gid-ru": ComponentProps<typeof import("C:/ml/sape/layouts/site-nedvizhimost-gid-ru.vue").default>,
    "site-puti-putevki-ru": ComponentProps<typeof import("C:/ml/sape/layouts/site-puti-putevki-ru.vue").default>,
    "site-real-estate-rent-com": ComponentProps<typeof import("C:/ml/sape/layouts/site-real-estate-rent-com.vue").default>,
    "site-remont-kvartir-ru": ComponentProps<typeof import("C:/ml/sape/layouts/site-remont-kvartir-ru.vue").default>,
    "site-stroy-materialy-ru": ComponentProps<typeof import("C:/ml/sape/layouts/site-stroy-materialy-ru.vue").default>,
    "site-travel-guide-com": ComponentProps<typeof import("C:/ml/sape/layouts/site-travel-guide-com.vue").default>,
    "site-web-hosting-ru": ComponentProps<typeof import("C:/ml/sape/layouts/site-web-hosting-ru.vue").default>,
    "site-web-smile-ru": ComponentProps<typeof import("C:/ml/sape/layouts/site-web-smile-ru.vue").default>,
    "site-xn-htbkafun0adjt5i-xn-p1ai": ComponentProps<typeof import("C:/ml/sape/layouts/site-xn-htbkafun0adjt5i-xn-p1ai.vue").default>,
}
  export type LayoutKey = keyof NuxtLayouts extends never ? string : keyof NuxtLayouts
  interface PageMeta {
    layout?: MaybeRef<LayoutKey | false> | ComputedRef<LayoutKey | false>
  }
}
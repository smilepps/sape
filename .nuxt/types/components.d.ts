
import type { DefineComponent, SlotsType } from 'vue'
type IslandComponent<T> = DefineComponent<{}, {refresh: () => Promise<void>}, {}, {}, {}, {}, {}, {}, {}, {}, {}, {}, SlotsType<{ fallback: { error: unknown } }>> & T

type HydrationStrategies = {
  hydrateOnVisible?: IntersectionObserverInit | true
  hydrateOnIdle?: number | true
  hydrateOnInteraction?: keyof HTMLElementEventMap | Array<keyof HTMLElementEventMap> | true
  hydrateOnMediaQuery?: string
  hydrateAfter?: number
  hydrateWhen?: boolean
  hydrateNever?: true
}
type LazyComponent<T> = DefineComponent<HydrationStrategies, {}, {}, {}, {}, {}, {}, { hydrated: () => void }> & T

interface _GlobalComponents {
  AdManagerBlock: typeof import("../../components/AdManagerBlock.vue")['default']
  AdSenseBlock: typeof import("../../components/AdSenseBlock.vue")['default']
  AdSlot: typeof import("../../components/AdSlot.vue")['default']
  Breadcrumbs: typeof import("../../components/Breadcrumbs.vue")['default']
  DirectBlock: typeof import("../../components/DirectBlock.vue")['default']
  Footer: typeof import("../../components/Footer.vue")['default']
  Header: typeof import("../../components/Header.vue")['default']
  LikeButton: typeof import("../../components/LikeButton.vue")['default']
  NativeBlock: typeof import("../../components/NativeBlock.vue")['default']
  PopularArticles: typeof import("../../components/PopularArticles.vue")['default']
  PopularTags: typeof import("../../components/PopularTags.vue")['default']
  RelatedArticles: typeof import("../../components/RelatedArticles.vue")['default']
  RsyaBlock: typeof import("../../components/RsyaBlock.vue")['default']
  SapeBlock: typeof import("../../components/SapeBlock.vue")['default']
  SitePage: typeof import("../../components/SitePage.vue")['default']
  TableOfContents: typeof import("../../components/TableOfContents.vue")['default']
  VkBlock: typeof import("../../components/VkBlock.vue")['default']
  TopicAvtoFooter: typeof import("../../components/topic/avto/AvtoFooter.vue")['default']
  TopicAvtoHeader: typeof import("../../components/topic/avto/AvtoHeader.vue")['default']
  TopicAvtoHome: typeof import("../../components/topic/avto/AvtoHome.vue")['default']
  TopicAvtoLayout: typeof import("../../components/topic/avto/Layout.vue")['default']
  TopicBioLocalhostBioFooter: typeof import("../../components/topic/bio-localhost/BioFooter.vue")['default']
  TopicBioLocalhostBioHeader: typeof import("../../components/topic/bio-localhost/BioHeader.vue")['default']
  TopicBioLocalhostBioHome: typeof import("../../components/topic/bio-localhost/BioHome.vue")['default']
  TopicBioLocalhostLayout: typeof import("../../components/topic/bio-localhost/Layout.vue")['default']
  TopicBioFooter: typeof import("../../components/topic/bio/BioFooter.vue")['default']
  TopicBioHeader: typeof import("../../components/topic/bio/BioHeader.vue")['default']
  TopicBioHome: typeof import("../../components/topic/bio/BioHome.vue")['default']
  TopicBioLayout: typeof import("../../components/topic/bio/Layout.vue")['default']
  TopicDefaultFooter: typeof import("../../components/topic/default/DefaultFooter.vue")['default']
  TopicDefaultHeader: typeof import("../../components/topic/default/DefaultHeader.vue")['default']
  TopicDefaultLayout: typeof import("../../components/topic/default/Layout.vue")['default']
  TopicDiyFooter: typeof import("../../components/topic/diy/DiyFooter.vue")['default']
  TopicDiyHeader: typeof import("../../components/topic/diy/DiyHeader.vue")['default']
  TopicDiyHome: typeof import("../../components/topic/diy/DiyHome.vue")['default']
  TopicDiyLayout: typeof import("../../components/topic/diy/Layout.vue")['default']
  TopicHostingFooter: typeof import("../../components/topic/hosting/HostingFooter.vue")['default']
  TopicHostingHeader: typeof import("../../components/topic/hosting/HostingHeader.vue")['default']
  TopicHostingHome: typeof import("../../components/topic/hosting/HostingHome.vue")['default']
  TopicHostingLayout: typeof import("../../components/topic/hosting/Layout.vue")['default']
  TopicInteriorFooter: typeof import("../../components/topic/interior/InteriorFooter.vue")['default']
  TopicInteriorHeader: typeof import("../../components/topic/interior/InteriorHeader.vue")['default']
  TopicInteriorHome: typeof import("../../components/topic/interior/InteriorHome.vue")['default']
  TopicInteriorLayout: typeof import("../../components/topic/interior/Layout.vue")['default']
  TopicRealEstateLayout: typeof import("../../components/topic/real-estate/Layout.vue")['default']
  TopicRealEstateFooter: typeof import("../../components/topic/real-estate/RealEstateFooter.vue")['default']
  TopicRealEstateHeader: typeof import("../../components/topic/real-estate/RealEstateHeader.vue")['default']
  TopicRealEstateHome: typeof import("../../components/topic/real-estate/RealEstateHome.vue")['default']
  TopicRemontLayout: typeof import("../../components/topic/remont/Layout.vue")['default']
  TopicRemontFooter: typeof import("../../components/topic/remont/RemontFooter.vue")['default']
  TopicRemontHeader: typeof import("../../components/topic/remont/RemontHeader.vue")['default']
  TopicRemontHome: typeof import("../../components/topic/remont/RemontHome.vue")['default']
  TopicStroyLayout: typeof import("../../components/topic/stroy/Layout.vue")['default']
  TopicStroyFooter: typeof import("../../components/topic/stroy/StroyFooter.vue")['default']
  TopicStroyHeader: typeof import("../../components/topic/stroy/StroyHeader.vue")['default']
  TopicStroyHome: typeof import("../../components/topic/stroy/StroyHome.vue")['default']
  TopicTechLayout: typeof import("../../components/topic/tech/Layout.vue")['default']
  TopicTechFooter: typeof import("../../components/topic/tech/TechFooter.vue")['default']
  TopicTechHeader: typeof import("../../components/topic/tech/TechHeader.vue")['default']
  TopicTechHome: typeof import("../../components/topic/tech/TechHome.vue")['default']
  TopicTravelLayout: typeof import("../../components/topic/travel/Layout.vue")['default']
  TopicTravelFooter: typeof import("../../components/topic/travel/TravelFooter.vue")['default']
  TopicTravelHeader: typeof import("../../components/topic/travel/TravelHeader.vue")['default']
  TopicTravelHome: typeof import("../../components/topic/travel/TravelHome.vue")['default']
  NuxtWelcome: typeof import("../../node_modules/nuxt/dist/app/components/welcome.vue")['default']
  NuxtLayout: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-layout")['default']
  NuxtErrorBoundary: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']
  ClientOnly: typeof import("../../node_modules/nuxt/dist/app/components/client-only")['default']
  DevOnly: typeof import("../../node_modules/nuxt/dist/app/components/dev-only")['default']
  ServerPlaceholder: typeof import("../../node_modules/nuxt/dist/app/components/server-placeholder")['default']
  NuxtLink: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-link")['default']
  NuxtLoadingIndicator: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']
  NuxtTime: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']
  NuxtRouteAnnouncer: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']
  NuxtImg: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']
  NuxtPicture: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']
  NuxtPage: typeof import("../../node_modules/nuxt/dist/pages/runtime/page")['default']
  NoScript: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['NoScript']
  Link: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Link']
  Base: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Base']
  Title: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Title']
  Meta: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Meta']
  Style: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Style']
  Head: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Head']
  Html: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Html']
  Body: typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Body']
  NuxtIsland: typeof import("../../node_modules/nuxt/dist/app/components/nuxt-island")['default']
  LazyAdManagerBlock: LazyComponent<typeof import("../../components/AdManagerBlock.vue")['default']>
  LazyAdSenseBlock: LazyComponent<typeof import("../../components/AdSenseBlock.vue")['default']>
  LazyAdSlot: LazyComponent<typeof import("../../components/AdSlot.vue")['default']>
  LazyBreadcrumbs: LazyComponent<typeof import("../../components/Breadcrumbs.vue")['default']>
  LazyDirectBlock: LazyComponent<typeof import("../../components/DirectBlock.vue")['default']>
  LazyFooter: LazyComponent<typeof import("../../components/Footer.vue")['default']>
  LazyHeader: LazyComponent<typeof import("../../components/Header.vue")['default']>
  LazyLikeButton: LazyComponent<typeof import("../../components/LikeButton.vue")['default']>
  LazyNativeBlock: LazyComponent<typeof import("../../components/NativeBlock.vue")['default']>
  LazyPopularArticles: LazyComponent<typeof import("../../components/PopularArticles.vue")['default']>
  LazyPopularTags: LazyComponent<typeof import("../../components/PopularTags.vue")['default']>
  LazyRelatedArticles: LazyComponent<typeof import("../../components/RelatedArticles.vue")['default']>
  LazyRsyaBlock: LazyComponent<typeof import("../../components/RsyaBlock.vue")['default']>
  LazySapeBlock: LazyComponent<typeof import("../../components/SapeBlock.vue")['default']>
  LazySitePage: LazyComponent<typeof import("../../components/SitePage.vue")['default']>
  LazyTableOfContents: LazyComponent<typeof import("../../components/TableOfContents.vue")['default']>
  LazyVkBlock: LazyComponent<typeof import("../../components/VkBlock.vue")['default']>
  LazyTopicAvtoFooter: LazyComponent<typeof import("../../components/topic/avto/AvtoFooter.vue")['default']>
  LazyTopicAvtoHeader: LazyComponent<typeof import("../../components/topic/avto/AvtoHeader.vue")['default']>
  LazyTopicAvtoHome: LazyComponent<typeof import("../../components/topic/avto/AvtoHome.vue")['default']>
  LazyTopicAvtoLayout: LazyComponent<typeof import("../../components/topic/avto/Layout.vue")['default']>
  LazyTopicBioLocalhostBioFooter: LazyComponent<typeof import("../../components/topic/bio-localhost/BioFooter.vue")['default']>
  LazyTopicBioLocalhostBioHeader: LazyComponent<typeof import("../../components/topic/bio-localhost/BioHeader.vue")['default']>
  LazyTopicBioLocalhostBioHome: LazyComponent<typeof import("../../components/topic/bio-localhost/BioHome.vue")['default']>
  LazyTopicBioLocalhostLayout: LazyComponent<typeof import("../../components/topic/bio-localhost/Layout.vue")['default']>
  LazyTopicBioFooter: LazyComponent<typeof import("../../components/topic/bio/BioFooter.vue")['default']>
  LazyTopicBioHeader: LazyComponent<typeof import("../../components/topic/bio/BioHeader.vue")['default']>
  LazyTopicBioHome: LazyComponent<typeof import("../../components/topic/bio/BioHome.vue")['default']>
  LazyTopicBioLayout: LazyComponent<typeof import("../../components/topic/bio/Layout.vue")['default']>
  LazyTopicDefaultFooter: LazyComponent<typeof import("../../components/topic/default/DefaultFooter.vue")['default']>
  LazyTopicDefaultHeader: LazyComponent<typeof import("../../components/topic/default/DefaultHeader.vue")['default']>
  LazyTopicDefaultLayout: LazyComponent<typeof import("../../components/topic/default/Layout.vue")['default']>
  LazyTopicDiyFooter: LazyComponent<typeof import("../../components/topic/diy/DiyFooter.vue")['default']>
  LazyTopicDiyHeader: LazyComponent<typeof import("../../components/topic/diy/DiyHeader.vue")['default']>
  LazyTopicDiyHome: LazyComponent<typeof import("../../components/topic/diy/DiyHome.vue")['default']>
  LazyTopicDiyLayout: LazyComponent<typeof import("../../components/topic/diy/Layout.vue")['default']>
  LazyTopicHostingFooter: LazyComponent<typeof import("../../components/topic/hosting/HostingFooter.vue")['default']>
  LazyTopicHostingHeader: LazyComponent<typeof import("../../components/topic/hosting/HostingHeader.vue")['default']>
  LazyTopicHostingHome: LazyComponent<typeof import("../../components/topic/hosting/HostingHome.vue")['default']>
  LazyTopicHostingLayout: LazyComponent<typeof import("../../components/topic/hosting/Layout.vue")['default']>
  LazyTopicInteriorFooter: LazyComponent<typeof import("../../components/topic/interior/InteriorFooter.vue")['default']>
  LazyTopicInteriorHeader: LazyComponent<typeof import("../../components/topic/interior/InteriorHeader.vue")['default']>
  LazyTopicInteriorHome: LazyComponent<typeof import("../../components/topic/interior/InteriorHome.vue")['default']>
  LazyTopicInteriorLayout: LazyComponent<typeof import("../../components/topic/interior/Layout.vue")['default']>
  LazyTopicRealEstateLayout: LazyComponent<typeof import("../../components/topic/real-estate/Layout.vue")['default']>
  LazyTopicRealEstateFooter: LazyComponent<typeof import("../../components/topic/real-estate/RealEstateFooter.vue")['default']>
  LazyTopicRealEstateHeader: LazyComponent<typeof import("../../components/topic/real-estate/RealEstateHeader.vue")['default']>
  LazyTopicRealEstateHome: LazyComponent<typeof import("../../components/topic/real-estate/RealEstateHome.vue")['default']>
  LazyTopicRemontLayout: LazyComponent<typeof import("../../components/topic/remont/Layout.vue")['default']>
  LazyTopicRemontFooter: LazyComponent<typeof import("../../components/topic/remont/RemontFooter.vue")['default']>
  LazyTopicRemontHeader: LazyComponent<typeof import("../../components/topic/remont/RemontHeader.vue")['default']>
  LazyTopicRemontHome: LazyComponent<typeof import("../../components/topic/remont/RemontHome.vue")['default']>
  LazyTopicStroyLayout: LazyComponent<typeof import("../../components/topic/stroy/Layout.vue")['default']>
  LazyTopicStroyFooter: LazyComponent<typeof import("../../components/topic/stroy/StroyFooter.vue")['default']>
  LazyTopicStroyHeader: LazyComponent<typeof import("../../components/topic/stroy/StroyHeader.vue")['default']>
  LazyTopicStroyHome: LazyComponent<typeof import("../../components/topic/stroy/StroyHome.vue")['default']>
  LazyTopicTechLayout: LazyComponent<typeof import("../../components/topic/tech/Layout.vue")['default']>
  LazyTopicTechFooter: LazyComponent<typeof import("../../components/topic/tech/TechFooter.vue")['default']>
  LazyTopicTechHeader: LazyComponent<typeof import("../../components/topic/tech/TechHeader.vue")['default']>
  LazyTopicTechHome: LazyComponent<typeof import("../../components/topic/tech/TechHome.vue")['default']>
  LazyTopicTravelLayout: LazyComponent<typeof import("../../components/topic/travel/Layout.vue")['default']>
  LazyTopicTravelFooter: LazyComponent<typeof import("../../components/topic/travel/TravelFooter.vue")['default']>
  LazyTopicTravelHeader: LazyComponent<typeof import("../../components/topic/travel/TravelHeader.vue")['default']>
  LazyTopicTravelHome: LazyComponent<typeof import("../../components/topic/travel/TravelHome.vue")['default']>
  LazyNuxtWelcome: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/welcome.vue")['default']>
  LazyNuxtLayout: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-layout")['default']>
  LazyNuxtErrorBoundary: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']>
  LazyClientOnly: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/client-only")['default']>
  LazyDevOnly: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/dev-only")['default']>
  LazyServerPlaceholder: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/server-placeholder")['default']>
  LazyNuxtLink: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-link")['default']>
  LazyNuxtLoadingIndicator: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']>
  LazyNuxtTime: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']>
  LazyNuxtRouteAnnouncer: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']>
  LazyNuxtImg: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']>
  LazyNuxtPicture: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']>
  LazyNuxtPage: LazyComponent<typeof import("../../node_modules/nuxt/dist/pages/runtime/page")['default']>
  LazyNoScript: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['NoScript']>
  LazyLink: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Link']>
  LazyBase: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Base']>
  LazyTitle: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Title']>
  LazyMeta: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Meta']>
  LazyStyle: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Style']>
  LazyHead: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Head']>
  LazyHtml: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Html']>
  LazyBody: LazyComponent<typeof import("../../node_modules/nuxt/dist/head/runtime/components")['Body']>
  LazyNuxtIsland: LazyComponent<typeof import("../../node_modules/nuxt/dist/app/components/nuxt-island")['default']>
}

declare module 'vue' {
  export interface GlobalComponents extends _GlobalComponents { }
}

export {}

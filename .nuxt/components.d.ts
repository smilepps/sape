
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


export const AdManagerBlock: typeof import("../components/AdManagerBlock.vue")['default']
export const AdSenseBlock: typeof import("../components/AdSenseBlock.vue")['default']
export const AdSlot: typeof import("../components/AdSlot.vue")['default']
export const Breadcrumbs: typeof import("../components/Breadcrumbs.vue")['default']
export const DirectBlock: typeof import("../components/DirectBlock.vue")['default']
export const Footer: typeof import("../components/Footer.vue")['default']
export const Header: typeof import("../components/Header.vue")['default']
export const LikeButton: typeof import("../components/LikeButton.vue")['default']
export const NativeBlock: typeof import("../components/NativeBlock.vue")['default']
export const PopularArticles: typeof import("../components/PopularArticles.vue")['default']
export const PopularTags: typeof import("../components/PopularTags.vue")['default']
export const RsyaBlock: typeof import("../components/RsyaBlock.vue")['default']
export const SapeBlock: typeof import("../components/SapeBlock.vue")['default']
export const SitePage: typeof import("../components/SitePage.vue")['default']
export const VkBlock: typeof import("../components/VkBlock.vue")['default']
export const TopicAvtoFooter: typeof import("../components/topic/avto/AvtoFooter.vue")['default']
export const TopicAvtoHeader: typeof import("../components/topic/avto/AvtoHeader.vue")['default']
export const TopicAvtoHome: typeof import("../components/topic/avto/AvtoHome.vue")['default']
export const TopicAvtoLayout: typeof import("../components/topic/avto/Layout.vue")['default']
export const TopicBioLocalhostBioFooter: typeof import("../components/topic/bio-localhost/BioFooter.vue")['default']
export const TopicBioLocalhostBioHeader: typeof import("../components/topic/bio-localhost/BioHeader.vue")['default']
export const TopicBioLocalhostBioHome: typeof import("../components/topic/bio-localhost/BioHome.vue")['default']
export const TopicBioLocalhostLayout: typeof import("../components/topic/bio-localhost/Layout.vue")['default']
export const TopicBioFooter: typeof import("../components/topic/bio/BioFooter.vue")['default']
export const TopicBioHeader: typeof import("../components/topic/bio/BioHeader.vue")['default']
export const TopicBioHome: typeof import("../components/topic/bio/BioHome.vue")['default']
export const TopicBioLayout: typeof import("../components/topic/bio/Layout.vue")['default']
export const TopicDefaultFooter: typeof import("../components/topic/default/DefaultFooter.vue")['default']
export const TopicDefaultHeader: typeof import("../components/topic/default/DefaultHeader.vue")['default']
export const TopicDefaultLayout: typeof import("../components/topic/default/Layout.vue")['default']
export const TopicDiyFooter: typeof import("../components/topic/diy/DiyFooter.vue")['default']
export const TopicDiyHeader: typeof import("../components/topic/diy/DiyHeader.vue")['default']
export const TopicDiyHome: typeof import("../components/topic/diy/DiyHome.vue")['default']
export const TopicDiyLayout: typeof import("../components/topic/diy/Layout.vue")['default']
export const TopicHostingFooter: typeof import("../components/topic/hosting/HostingFooter.vue")['default']
export const TopicHostingHeader: typeof import("../components/topic/hosting/HostingHeader.vue")['default']
export const TopicHostingHome: typeof import("../components/topic/hosting/HostingHome.vue")['default']
export const TopicHostingLayout: typeof import("../components/topic/hosting/Layout.vue")['default']
export const TopicInteriorFooter: typeof import("../components/topic/interior/InteriorFooter.vue")['default']
export const TopicInteriorHeader: typeof import("../components/topic/interior/InteriorHeader.vue")['default']
export const TopicInteriorHome: typeof import("../components/topic/interior/InteriorHome.vue")['default']
export const TopicInteriorLayout: typeof import("../components/topic/interior/Layout.vue")['default']
export const TopicRealEstateLayout: typeof import("../components/topic/real-estate/Layout.vue")['default']
export const TopicRealEstateFooter: typeof import("../components/topic/real-estate/RealEstateFooter.vue")['default']
export const TopicRealEstateHeader: typeof import("../components/topic/real-estate/RealEstateHeader.vue")['default']
export const TopicRealEstateHome: typeof import("../components/topic/real-estate/RealEstateHome.vue")['default']
export const TopicRemontLayout: typeof import("../components/topic/remont/Layout.vue")['default']
export const TopicRemontFooter: typeof import("../components/topic/remont/RemontFooter.vue")['default']
export const TopicRemontHeader: typeof import("../components/topic/remont/RemontHeader.vue")['default']
export const TopicRemontHome: typeof import("../components/topic/remont/RemontHome.vue")['default']
export const TopicStroyLayout: typeof import("../components/topic/stroy/Layout.vue")['default']
export const TopicStroyFooter: typeof import("../components/topic/stroy/StroyFooter.vue")['default']
export const TopicStroyHeader: typeof import("../components/topic/stroy/StroyHeader.vue")['default']
export const TopicStroyHome: typeof import("../components/topic/stroy/StroyHome.vue")['default']
export const TopicTechLayout: typeof import("../components/topic/tech/Layout.vue")['default']
export const TopicTechFooter: typeof import("../components/topic/tech/TechFooter.vue")['default']
export const TopicTechHeader: typeof import("../components/topic/tech/TechHeader.vue")['default']
export const TopicTechHome: typeof import("../components/topic/tech/TechHome.vue")['default']
export const TopicTravelLayout: typeof import("../components/topic/travel/Layout.vue")['default']
export const TopicTravelFooter: typeof import("../components/topic/travel/TravelFooter.vue")['default']
export const TopicTravelHeader: typeof import("../components/topic/travel/TravelHeader.vue")['default']
export const TopicTravelHome: typeof import("../components/topic/travel/TravelHome.vue")['default']
export const NuxtWelcome: typeof import("../node_modules/nuxt/dist/app/components/welcome.vue")['default']
export const NuxtLayout: typeof import("../node_modules/nuxt/dist/app/components/nuxt-layout")['default']
export const NuxtErrorBoundary: typeof import("../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']
export const ClientOnly: typeof import("../node_modules/nuxt/dist/app/components/client-only")['default']
export const DevOnly: typeof import("../node_modules/nuxt/dist/app/components/dev-only")['default']
export const ServerPlaceholder: typeof import("../node_modules/nuxt/dist/app/components/server-placeholder")['default']
export const NuxtLink: typeof import("../node_modules/nuxt/dist/app/components/nuxt-link")['default']
export const NuxtLoadingIndicator: typeof import("../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']
export const NuxtTime: typeof import("../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']
export const NuxtRouteAnnouncer: typeof import("../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']
export const NuxtImg: typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']
export const NuxtPicture: typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']
export const NuxtPage: typeof import("../node_modules/nuxt/dist/pages/runtime/page")['default']
export const NoScript: typeof import("../node_modules/nuxt/dist/head/runtime/components")['NoScript']
export const Link: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Link']
export const Base: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Base']
export const Title: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Title']
export const Meta: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Meta']
export const Style: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Style']
export const Head: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Head']
export const Html: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Html']
export const Body: typeof import("../node_modules/nuxt/dist/head/runtime/components")['Body']
export const NuxtIsland: typeof import("../node_modules/nuxt/dist/app/components/nuxt-island")['default']
export const LazyAdManagerBlock: LazyComponent<typeof import("../components/AdManagerBlock.vue")['default']>
export const LazyAdSenseBlock: LazyComponent<typeof import("../components/AdSenseBlock.vue")['default']>
export const LazyAdSlot: LazyComponent<typeof import("../components/AdSlot.vue")['default']>
export const LazyBreadcrumbs: LazyComponent<typeof import("../components/Breadcrumbs.vue")['default']>
export const LazyDirectBlock: LazyComponent<typeof import("../components/DirectBlock.vue")['default']>
export const LazyFooter: LazyComponent<typeof import("../components/Footer.vue")['default']>
export const LazyHeader: LazyComponent<typeof import("../components/Header.vue")['default']>
export const LazyLikeButton: LazyComponent<typeof import("../components/LikeButton.vue")['default']>
export const LazyNativeBlock: LazyComponent<typeof import("../components/NativeBlock.vue")['default']>
export const LazyPopularArticles: LazyComponent<typeof import("../components/PopularArticles.vue")['default']>
export const LazyPopularTags: LazyComponent<typeof import("../components/PopularTags.vue")['default']>
export const LazyRsyaBlock: LazyComponent<typeof import("../components/RsyaBlock.vue")['default']>
export const LazySapeBlock: LazyComponent<typeof import("../components/SapeBlock.vue")['default']>
export const LazySitePage: LazyComponent<typeof import("../components/SitePage.vue")['default']>
export const LazyVkBlock: LazyComponent<typeof import("../components/VkBlock.vue")['default']>
export const LazyTopicAvtoFooter: LazyComponent<typeof import("../components/topic/avto/AvtoFooter.vue")['default']>
export const LazyTopicAvtoHeader: LazyComponent<typeof import("../components/topic/avto/AvtoHeader.vue")['default']>
export const LazyTopicAvtoHome: LazyComponent<typeof import("../components/topic/avto/AvtoHome.vue")['default']>
export const LazyTopicAvtoLayout: LazyComponent<typeof import("../components/topic/avto/Layout.vue")['default']>
export const LazyTopicBioLocalhostBioFooter: LazyComponent<typeof import("../components/topic/bio-localhost/BioFooter.vue")['default']>
export const LazyTopicBioLocalhostBioHeader: LazyComponent<typeof import("../components/topic/bio-localhost/BioHeader.vue")['default']>
export const LazyTopicBioLocalhostBioHome: LazyComponent<typeof import("../components/topic/bio-localhost/BioHome.vue")['default']>
export const LazyTopicBioLocalhostLayout: LazyComponent<typeof import("../components/topic/bio-localhost/Layout.vue")['default']>
export const LazyTopicBioFooter: LazyComponent<typeof import("../components/topic/bio/BioFooter.vue")['default']>
export const LazyTopicBioHeader: LazyComponent<typeof import("../components/topic/bio/BioHeader.vue")['default']>
export const LazyTopicBioHome: LazyComponent<typeof import("../components/topic/bio/BioHome.vue")['default']>
export const LazyTopicBioLayout: LazyComponent<typeof import("../components/topic/bio/Layout.vue")['default']>
export const LazyTopicDefaultFooter: LazyComponent<typeof import("../components/topic/default/DefaultFooter.vue")['default']>
export const LazyTopicDefaultHeader: LazyComponent<typeof import("../components/topic/default/DefaultHeader.vue")['default']>
export const LazyTopicDefaultLayout: LazyComponent<typeof import("../components/topic/default/Layout.vue")['default']>
export const LazyTopicDiyFooter: LazyComponent<typeof import("../components/topic/diy/DiyFooter.vue")['default']>
export const LazyTopicDiyHeader: LazyComponent<typeof import("../components/topic/diy/DiyHeader.vue")['default']>
export const LazyTopicDiyHome: LazyComponent<typeof import("../components/topic/diy/DiyHome.vue")['default']>
export const LazyTopicDiyLayout: LazyComponent<typeof import("../components/topic/diy/Layout.vue")['default']>
export const LazyTopicHostingFooter: LazyComponent<typeof import("../components/topic/hosting/HostingFooter.vue")['default']>
export const LazyTopicHostingHeader: LazyComponent<typeof import("../components/topic/hosting/HostingHeader.vue")['default']>
export const LazyTopicHostingHome: LazyComponent<typeof import("../components/topic/hosting/HostingHome.vue")['default']>
export const LazyTopicHostingLayout: LazyComponent<typeof import("../components/topic/hosting/Layout.vue")['default']>
export const LazyTopicInteriorFooter: LazyComponent<typeof import("../components/topic/interior/InteriorFooter.vue")['default']>
export const LazyTopicInteriorHeader: LazyComponent<typeof import("../components/topic/interior/InteriorHeader.vue")['default']>
export const LazyTopicInteriorHome: LazyComponent<typeof import("../components/topic/interior/InteriorHome.vue")['default']>
export const LazyTopicInteriorLayout: LazyComponent<typeof import("../components/topic/interior/Layout.vue")['default']>
export const LazyTopicRealEstateLayout: LazyComponent<typeof import("../components/topic/real-estate/Layout.vue")['default']>
export const LazyTopicRealEstateFooter: LazyComponent<typeof import("../components/topic/real-estate/RealEstateFooter.vue")['default']>
export const LazyTopicRealEstateHeader: LazyComponent<typeof import("../components/topic/real-estate/RealEstateHeader.vue")['default']>
export const LazyTopicRealEstateHome: LazyComponent<typeof import("../components/topic/real-estate/RealEstateHome.vue")['default']>
export const LazyTopicRemontLayout: LazyComponent<typeof import("../components/topic/remont/Layout.vue")['default']>
export const LazyTopicRemontFooter: LazyComponent<typeof import("../components/topic/remont/RemontFooter.vue")['default']>
export const LazyTopicRemontHeader: LazyComponent<typeof import("../components/topic/remont/RemontHeader.vue")['default']>
export const LazyTopicRemontHome: LazyComponent<typeof import("../components/topic/remont/RemontHome.vue")['default']>
export const LazyTopicStroyLayout: LazyComponent<typeof import("../components/topic/stroy/Layout.vue")['default']>
export const LazyTopicStroyFooter: LazyComponent<typeof import("../components/topic/stroy/StroyFooter.vue")['default']>
export const LazyTopicStroyHeader: LazyComponent<typeof import("../components/topic/stroy/StroyHeader.vue")['default']>
export const LazyTopicStroyHome: LazyComponent<typeof import("../components/topic/stroy/StroyHome.vue")['default']>
export const LazyTopicTechLayout: LazyComponent<typeof import("../components/topic/tech/Layout.vue")['default']>
export const LazyTopicTechFooter: LazyComponent<typeof import("../components/topic/tech/TechFooter.vue")['default']>
export const LazyTopicTechHeader: LazyComponent<typeof import("../components/topic/tech/TechHeader.vue")['default']>
export const LazyTopicTechHome: LazyComponent<typeof import("../components/topic/tech/TechHome.vue")['default']>
export const LazyTopicTravelLayout: LazyComponent<typeof import("../components/topic/travel/Layout.vue")['default']>
export const LazyTopicTravelFooter: LazyComponent<typeof import("../components/topic/travel/TravelFooter.vue")['default']>
export const LazyTopicTravelHeader: LazyComponent<typeof import("../components/topic/travel/TravelHeader.vue")['default']>
export const LazyTopicTravelHome: LazyComponent<typeof import("../components/topic/travel/TravelHome.vue")['default']>
export const LazyNuxtWelcome: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/welcome.vue")['default']>
export const LazyNuxtLayout: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-layout")['default']>
export const LazyNuxtErrorBoundary: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-error-boundary.vue")['default']>
export const LazyClientOnly: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/client-only")['default']>
export const LazyDevOnly: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/dev-only")['default']>
export const LazyServerPlaceholder: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/server-placeholder")['default']>
export const LazyNuxtLink: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-link")['default']>
export const LazyNuxtLoadingIndicator: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-loading-indicator")['default']>
export const LazyNuxtTime: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-time.vue")['default']>
export const LazyNuxtRouteAnnouncer: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-route-announcer")['default']>
export const LazyNuxtImg: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtImg']>
export const LazyNuxtPicture: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-stubs")['NuxtPicture']>
export const LazyNuxtPage: LazyComponent<typeof import("../node_modules/nuxt/dist/pages/runtime/page")['default']>
export const LazyNoScript: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['NoScript']>
export const LazyLink: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Link']>
export const LazyBase: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Base']>
export const LazyTitle: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Title']>
export const LazyMeta: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Meta']>
export const LazyStyle: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Style']>
export const LazyHead: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Head']>
export const LazyHtml: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Html']>
export const LazyBody: LazyComponent<typeof import("../node_modules/nuxt/dist/head/runtime/components")['Body']>
export const LazyNuxtIsland: LazyComponent<typeof import("../node_modules/nuxt/dist/app/components/nuxt-island")['default']>

export const componentNames: string[]

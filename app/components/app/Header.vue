<template>
  <header class="bg-navy-900 w-full text-white">
    <div class="h-auto">
      
      <!-- informasi (desktop only) -->
      <div class="border-b border-navy-700">
        <div class="hidden md:flex w-3/4 mx-auto justify-between items-center py-2 ">
          <div class="basis-1/4">
            <ULink to="/hubungi-kami" class="text-xs mx-2 text-white/90 hover:text-white transition-colors">
              Hubungi Kami<template v-if="contactWa"> : {{ contactWa }}</template>
            </ULink>
          </div>
          <div></div>
          <div class="basis-2/4">
            <p class="text-xs text-right mx-2 flex items-center justify-end gap-2 flex-wrap">
              <ULink to="/panduan-belanja" class="text-white/90 hover:text-white transition-colors">Panduan Belanja</ULink>
              <span class="opacity-50">|</span>
              <ULink to="/panduan-berjualan" class="text-white/90 hover:text-white transition-colors">Panduan Berjualan</ULink>
              <span class="opacity-50">|</span>
              <ULink to="/tentang-kami" class="text-white/90 hover:text-white transition-colors">Tentang Kami</ULink>
              <span class="opacity-50">|</span>
              <ULink to="/blog" class="text-white/90 hover:text-white transition-colors">Blogs</ULink>
              <span class="opacity-50">|</span>
              <ULink to="/karir" class="text-white/90 hover:text-white transition-colors">Karir</ULink>
              <span class="opacity-50">|</span>
              <ULink to="/pusat-bantuan" class="text-white/90 hover:text-white transition-colors">Pusat Bantuan</ULink>
            </p>
          </div>
        </div>
      </div>

      <!-- header utama -->
      <div class="w-full py-4">
        <div class="flex flex-col md:flex-row w-full md:w-3/4 mx-auto justify-between items-center gap-4 ">
          <!-- Logo -->
          <div class="w-full md:basis-1/6 md:text-left">

            <div class="flex">
              <!-- Drawer -->
              <div class="visible md:hidden basis1/4 pl-4">
                <UDrawer v-model:open="drawerOpen" direction="left">
                  <UButton color="neutral" variant="subtle" trailing-icon="lucide:menu" aria-label="Buka menu" @click="drawerOpen = true" />

                  <template #content>
                    <!-- min-w-72 + m-4 muat di drawer (lebar layar - 2rem) sampai HP 360 px; min-w-96 terpotong di kiri (F-89) -->
                    <LazyAppSidebar class="min-w-72 min-h-96 size-full m-4" />
                  </template>
                </UDrawer>
              </div>

              <!-- LOGO -->
              <div class="w-full text-left ">
                <ULink to="/" class="flex w-fit ml-1 mr-2 md:mx-2">
                  <AppLogo class="text-white" />
                </ULink>
              </div>

              <div class="basis-1/6 flex md:hidden pr-4">
                <AppAuthButtons />
              </div>

            </div>
          </div>

          <!-- Search box -->
          <div class="basis-1/2 w-full md:w-auto">
            <UFieldGroup class="w-full mx-auto px-4">
              <UInput
                v-model="searchQuery"
                color="neutral"
                variant="outline"
                size="xl"
                placeholder="Search..."
                class="w-full"
                @keyup.enter="doSearch"
              />
              <UButton color="neutral" variant="subtle" icon="mdi:magnify" @click="doSearch" />
            </UFieldGroup>
          </div>

          <!-- DESKTOP -->
          <div class="basis-1/3 hidden md:flex justify-end">
            <AppAuthButtons />
          </div>

        </div>
      </div>

    </div>
  </header>
</template>

<script setup lang="ts">
// nomor dari setting WA_NUMBER, bukan hardcoded (F-71)
const { waNumber: contactWa } = useContactSettings()
import type { NavigationMenuItem } from '@nuxt/ui'

const router = useRouter()
const route = useRoute()
const searchQuery = ref((route.query.q as string) || '')

const drawerOpen = ref(false)
watch(() => route.path, () => { drawerOpen.value = false })

const doSearch = () => {
  const q = searchQuery.value.trim()
  if (q) router.push({ path: '/search', query: { q } })
}

const items = ref<NavigationMenuItem[]>([
  {
    label: 'Guide',
    icon: 'i-lucide-book-open',
    to: '/getting-started',
    children: [
      {
        label: 'Introduction',
        description: 'Fully styled and customizable components for Nuxt.',
        icon: 'i-lucide-house'
      },
      {
        label: 'Installation',
        description: 'Learn how to install and configure Nuxt UI in your application.',
        icon: 'i-lucide-cloud-download'
      },
      {
        label: 'Icons',
        icon: 'i-lucide-smile',
        description: 'You have nothing to do, @nuxt/icon will handle it automatically.'
      },
      {
        label: 'Colors',
        icon: 'i-lucide-swatch-book',
        description: 'Choose a primary and a neutral color from your Tailwind CSS theme.'
      },
      {
        label: 'Theme',
        icon: 'i-lucide-cog',
        description: 'You can customize components by using the `class` / `ui` props or in your app.config.ts.'
      }
    ]
  },
  {
    label: 'Composables',
    icon: 'i-lucide-database',
    to: '/composables',
    children: [
      {
        label: 'defineShortcuts',
        icon: 'i-lucide-file-text',
        description: 'Define shortcuts for your application.',
        to: '/composables/define-shortcuts'
      },
      {
        label: 'useOverlay',
        icon: 'i-lucide-file-text',
        description: 'Display a modal/slideover within your application.',
        to: '/composables/use-overlay'
      },
      {
        label: 'useToast',
        icon: 'i-lucide-file-text',
        description: 'Display a toast within your application.',
        to: '/composables/use-toast'
      }
    ]
  },
  {
    label: 'Components',
    icon: 'i-lucide-box',
    to: '/components',
    active: true,
    children: [
      {
        label: 'Link',
        icon: 'i-lucide-file-text',
        description: 'Use NuxtLink with superpowers.',
        to: '/components/link'
      },
      {
        label: 'Modal',
        icon: 'i-lucide-file-text',
        description: 'Display a modal within your application.',
        to: '/components/modal'
      },
      {
        label: 'NavigationMenu',
        icon: 'i-lucide-file-text',
        description: 'Display a list of links.',
        to: '/components/navigation-menu'
      },
      {
        label: 'Pagination',
        icon: 'i-lucide-file-text',
        description: 'Display a list of pages.',
        to: '/components/pagination'
      },
      {
        label: 'Popover',
        icon: 'i-lucide-file-text',
        description: 'Display a non-modal dialog that floats around a trigger element.',
        to: '/components/popover'
      },
      {
        label: 'Progress',
        icon: 'i-lucide-file-text',
        description: 'Show a horizontal bar to indicate task progression.',
        to: '/components/progress'
      }
    ]
  },
  {
    label: 'GitHub',
    icon: 'i-simple-icons-github',
    badge: '3.8k',
    to: 'https://github.com/nuxt/ui',
    target: '_blank'
  },
  {
    label: 'Help',
    icon: 'i-lucide-circle-help',
    disabled: true
  }
])


</script>
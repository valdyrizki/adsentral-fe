<template>
  <!-- Back Button and Title Section  -->
  <div class="max-w-xl flex gap-2 ">
    <NuxtLink class="text-base font-medium flex items-center gap-1" to="/seller/order">
      <UIcon name="mdi:arrow-left" class="size-5 text-gray-400" />
      Kembali
    </NuxtLink>
    <h1 class="text-base font-medium ">|</h1>
    <h1 class="text-base font-medium ">Order Detail</h1>
  </div>

  <ClientOnly>
    <template #fallback>
      <div class="mt-4"><AppLoadingSkeleton /></div>
    </template>
  <!-- Loading -->
  <div v-if="pending">
    <AppLoadingSkeleton/>
  </div>

  <section v-else aria-labelledby="order-heading" class="mt-4 ">
    <div class="flex flex-col sm:flex-row gap-4 w-full bg-gray-100 p-2 rounded-lg overflow-hidden">
      
      <!-- Product Image   -->
      <div class="flex-none mx-auto">
        <NuxtLink :to="productPath(transaction?.product.id, transaction?.product.name)" class=" sm:order-first text-center">
          <img :src="getImageUrl(transaction?.product?.banner_url)" :alt="transaction?.product.name" class=" size-40 rounded-lg object-cover " />
        </NuxtLink>
      </div>

      <!-- Detail Order   -->
      <div class="flex-grow flex flex-col ">
        <!-- Konten atas yang akan memenuhi ruang -->
        <div class="flex flex-col gap-1">
          <div>
            <TransactionStatusBadge :status="transaction?.status" />
          </div>
          
          <div class="flex flex-row gap-2">
            <div class="basis-auto">
              <UAvatar
              :src="getImageUrl(transaction?.buyer_avatar_url)"
              :alt="transaction?.buyer_username"
              size="xs"
            />
            </div>
            <NuxtLink :to="`/profile/${transaction?.buyer_id}`">{{ transaction?.buyer_username }}</NuxtLink>
          </div>
          <div>
            <NuxtLink :to="productPath(transaction?.product.id, transaction?.product.name)" class="text-lg font-medium text-gray-900">{{ transaction?.product.name }}</NuxtLink>
          </div>
          <div>
            <p class="text-sm">Jumlah Pembelian : {{ transaction?.qty }} Pcs</p>
          </div>
        </div>

          <!-- Konten bawah yang akan didorong ke bawah -->
          <div class="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 sm:pt-0"> <!-- Gunakan 'mt-auto' untuk mendorong ke bawah; wrap agar tanggal tidak terpecah di HP (F-84) -->
            <div class="flex flex-row gap-1 items-center">
              <UIcon name="fa6-solid:rupiah-sign" class="size-3 text-gray-400" />
              <div class="text-xs">
                {{ transaction?.price.toLocaleString('id-ID') }} x {{ transaction?.qty }} = {{ transaction?.total_price.toLocaleString('id-ID')  }}
              </div>
            </div>

            <div class="col-span-3 flex flex-row gap-1 items-center">
              <UIcon name="mdi:calendar" class="size-3 text-gray-400" />
              <div class="text-xs">
                {{ dayjs(transaction?.created_at).format("YYYY-MM-DD HH:mm:ss")}}
              </div>
            </div>

            <div class="col-span-3 flex flex-row gap-1 items-center">
              <UIcon name="mdi:credit-card" class="size-3 text-gray-400" />
              <div class="text-xs">
                #{{ transaction?.payment_id }}
              </div>
            </div>
          </div>
      </div>

      <!-- di HP tombol boleh turun baris; wadahnya overflow-hidden, jadi tanpa wrap tombol terakhir terpotong (F-84) -->
      <div class="sm:ml-auto flex-none">
        <div class="flex flex-wrap sm:flex-nowrap sm:flex-col gap-2 items-center sm:items-end">
          <UBadge icon="mdi:receipt-text" size="lg" class="font-medium text-white">#{{ transaction?.id }}</UBadge>
          <UButton icon="uiw:message" size="lg" color="primary" variant="outline" @click="isChatOpen = true">Chat Pembeli</UButton>
          <UButton v-if="transaction?.status === 'REJECT'" icon="material-symbols:help-outline-rounded" color="error" variant="solid" size="xs" @click="isArbitrageRequestModal = true">Tangguhkan</UButton>
          <UButton icon="material-symbols:refresh" variant="outline" size="xs" @click="refreshHandler">Refresh</UButton>
        </div> 
      </div>
    </div>

    <!-- Catatan Pembeli -->
    <div class="mt-4  w-full bg-gray-100 p-2 rounded-lg overflow-hidden">
      <div class="flex flex-col gap-4 text-center">
        <div>
          <h1>Catatan Pembeli</h1>
        </div>
        <div>
          <p class="text-gray-600">{{ transaction?.order_request ?? "Tidak ada catatan"}} </p>
        </div>
      </div>
    </div>

    <!-- STATUS KLAIM GARANSI -->
    <div v-if="guarantee" class="mt-4 w-full rounded-lg overflow-hidden border border-yellow-300">
      <!-- Header -->
      <div class="flex items-center gap-2 flex-wrap p-3 bg-yellow-50">
        <UIcon name="material-symbols:shield" class="size-5 text-yellow-600" />
        <span class="font-semibold text-yellow-800">Klaim Garansi</span>
        <UBadge :color="guaranteeStatusColor(guarantee.status)" size="sm">{{ guaranteeStatusLabel(guarantee.status) }}</UBadge>
        <NuxtLink :to="`/seller/guarantee/${guarantee.id}`" class="ml-auto text-xs text-primary-500 hover:underline flex items-center gap-1">
          Kelola Klaim <UIcon name="mdi:chevron-right" class="size-3" />
        </NuxtLink>
      </div>

      <!-- Countdown: IN_REVIEW (seller harus respon) -->
      <div
        v-if="guarantee.status === 'IN_REVIEW'"
        class="p-3 border-t"
        :class="isGuaranteeDeadlineExpired ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'"
      >
        <div class="flex flex-col items-center gap-1 text-center py-1">
          <div class="flex items-center gap-2">
            <UIcon name="mdi:clock-alert-outline" class="size-4" :class="isGuaranteeDeadlineExpired ? 'text-red-500' : 'text-orange-500'" />
            <span class="text-sm font-semibold" :class="isGuaranteeDeadlineExpired ? 'text-red-600' : 'text-orange-700'">
              {{ isGuaranteeDeadlineExpired ? 'Batas Waktu Review Habis — Segera Respon!' : 'Harap Respon Klaim Garansi' }}
            </span>
          </div>
          <div v-if="!isGuaranteeDeadlineExpired" class="text-3xl font-mono font-bold tracking-widest text-orange-600">
            {{ guaranteeCountdownDisplay }}
          </div>
          <p class="text-xs" :class="isGuaranteeDeadlineExpired ? 'text-red-500' : 'text-orange-500'">
            {{ isGuaranteeDeadlineExpired
              ? `Deadline ${dayjs(guarantee.review_deadline).format('D MMM HH:mm')} telah lewat — Anda berisiko mendapat penalty.`
              : `Respon sebelum ${dayjs(guarantee.review_deadline).format('D MMM YYYY HH:mm')} untuk menghindari penalty.` }}
          </p>
          <div class="flex gap-2 justify-center pt-1">
            <UButton icon="mdi:check-circle-outline" color="success" variant="solid" size="sm" :loading="isGuaranteeSubmitting" @click="handleGuaranteeAccept">
              Terima Klaim
            </UButton>
            <UButton icon="mdi:close-circle" color="error" variant="outline" size="sm" :loading="isGuaranteeSubmitting" @click="isGuaranteeRejectModal = true">
              Tolak Klaim
            </UButton>
          </div>
        </div>
      </div>

      <!-- Countdown: IN_PROGRESS (seller harus kirim Garansi) -->
      <div
        v-if="guarantee.status === 'IN_PROGRESS'"
        class="p-3 border-t"
        :class="isGuaranteeDeadlineExpired ? 'bg-red-50 border-red-200' : 'bg-primary-50 border-primary-200'"
      >
        <div class="flex flex-col items-center gap-1 text-center py-1">
          <div class="flex items-center gap-2">
            <UIcon name="mdi:clock-alert-outline" class="size-4" :class="isGuaranteeDeadlineExpired ? 'text-red-500' : 'text-primary-500'" />
            <span class="text-sm font-semibold" :class="isGuaranteeDeadlineExpired ? 'text-red-600' : 'text-primary-700'">
              {{ isGuaranteeDeadlineExpired ? 'Batas Pengiriman Habis — Segera Kirim Garansi!' : 'Harap Kirim Garansi Garansi' }}
            </span>
          </div>
          <div v-if="!isGuaranteeDeadlineExpired" class="text-3xl font-mono font-bold tracking-widest text-primary-600">
            {{ guaranteeCountdownDisplay }}
          </div>
          <p class="text-xs" :class="isGuaranteeDeadlineExpired ? 'text-red-500' : 'text-primary-500'">
            {{ isGuaranteeDeadlineExpired
              ? `Deadline ${dayjs(guarantee.progress_deadline).format('D MMM HH:mm')} telah lewat — Anda berisiko mendapat penalty.`
              : `Kirim garansi sebelum ${dayjs(guarantee.progress_deadline).format('D MMM YYYY HH:mm')} untuk menghindari penalty.` }}
          </p>
        </div>
      </div>

      <!-- DONE -->
      <div v-if="guarantee.status === 'DONE'" class="p-3 border-t bg-green-50">
        <div class="flex items-center gap-2">
          <UIcon name="mdi:check-circle" class="size-4 text-green-600" />
          <span class="text-sm font-medium text-green-700">Akun garansi berhasil dikirimkan ke pembeli</span>
        </div>
        <p v-if="guarantee.seller_description" class="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{{ guarantee.seller_description }}</p>
        <div v-if="guarantee.file_url" class="mt-2">
          <UButton icon="mdi:download" color="primary" variant="soft" size="sm" @click="openSignedFile(guarantee.file_url, guarantee.file_ori_name ?? undefined)">
            {{ guarantee.file_ori_name }}
          </UButton>
        </div>
      </div>

      <!-- REJECTED -->
      <div v-if="guarantee.status === 'REJECTED'" class="p-3 border-t bg-red-50">
        <div class="flex items-center gap-2">
          <UIcon name="mdi:close-circle" class="size-4 text-red-500" />
          <span class="text-sm font-medium text-red-700">Klaim telah ditolak</span>
        </div>
        <p v-if="guarantee.seller_description" class="text-sm text-gray-600 mt-1 whitespace-pre-wrap">{{ guarantee.seller_description }}</p>
      </div>

      <!-- Keluhan -->
      <div class="p-3 border-t bg-white">
        <p class="text-sm font-medium text-gray-700">Keluhan Pembeli:</p>
        <p class="text-sm text-gray-600 mt-1">{{ guarantee.complain_description }}</p>
      </div>

      <!-- Aksi Kirim Garansi -->
      <div v-if="guarantee.status === 'IN_PROGRESS'" class="p-3 border-t bg-white flex justify-center">
        <UButton icon="material-symbols:shield" color="warning" variant="solid" size="sm" :loading="isGuaranteeSubmitting" @click="isSendGuaranteeModal = true">
          Kirim Garansi
        </UButton>
      </div>

      <div class="p-3 border-t bg-gray-50 text-xs text-gray-400">
        Diajukan: {{ dayjs(guarantee.created_at).format('D MMM YYYY HH:mm') }}
      </div>
    </div>

    <!-- COUNTDOWN Auto Cancel Jika buyer tidak melakukan pembayaran > 24 jam -->
    <div
      v-if="transaction?.status === 'UNPAID'"
      class="mt-4 w-full p-3 rounded-lg overflow-hidden border"
      :class="isCountdownExpired ? 'bg-red-50 border-red-300' : 'bg-orange-50 border-orange-200'"
    >
      <div class="flex flex-col items-center gap-2 text-center py-1">
        <div class="flex items-center gap-2">
          <UIcon
            name="mdi:clock-alert-outline"
            class="size-5"
            :class="isCountdownExpired ? 'text-red-500' : 'text-orange-500'"
          />
          <span class="font-semibold" :class="isCountdownExpired ? 'text-red-600' : 'text-orange-600'">
            {{ isCountdownExpired ? 'Waktu Pembayaran Habis!' : 'Batas Waktu Pembayaran' }}
          </span>
        </div>
        <div v-if="!isCountdownExpired" class="text-4xl font-mono font-bold tracking-widest text-orange-600">
          {{ countdownDisplay }}
        </div>
        <p class="text-sm" :class="isCountdownExpired ? 'text-red-500' : 'text-orange-500'">
          {{ isCountdownExpired
            ? 'Transaksi akan dibatalkan otomatis oleh sistem.'
            : 'Menunggu pembayaran dari pembeli...'
          }}
        </p>
      </div>
    </div>

    <!-- Terima/Tolak Pesanan (Khusus Seller) -->
    <div class="mt-4  w-full bg-yellow-100 p-2 rounded-lg overflow-hidden" v-if="transaction?.status === 'PAID'">
      <div class="flex flex-col gap-2 text-center">
        <div>
          <h1>Respon Pesanan!</h1>
        </div>

        <!-- Countdown konfirmasi seller -->
        <div
          class="mx-auto w-full max-w-sm rounded-lg border px-4 py-2"
          :class="isConfirmExpired ? 'bg-red-50 border-red-300' : 'bg-white border-yellow-300'"
        >
          <div class="flex flex-col items-center gap-1">
            <div class="flex items-center gap-1 text-sm font-medium" :class="isConfirmExpired ? 'text-red-600' : 'text-yellow-700'">
              <UIcon name="mdi:clock-alert-outline" class="size-4" />
              {{ isConfirmExpired ? 'Batas waktu konfirmasi habis!' : 'Sisa waktu konfirmasi' }}
            </div>
            <div v-if="!isConfirmExpired" class="text-3xl font-mono font-bold tracking-widest text-yellow-600">
              {{ confirmCountdownDisplay }}
            </div>
            <p class="text-xs" :class="isConfirmExpired ? 'text-red-500' : 'text-yellow-600'">
              {{ isConfirmExpired
                ? 'Segera hubungi admin jika ada kendala.'
                : 'Konfirmasi sebelum pesanan dibatalkan otomatis oleh sistem.'
              }}
            </p>
          </div>
        </div>

        <div class="flex gap-4 justify-center">
          <UButton icon="mdi:check-circle-outline" color="primary" variant="solid" size="md" :loading="acceptingId === 'confirm'" @click="handleConfirmOrder">Terima Pesanan</UButton>
          <UButton
            v-if="transaction?.status === 'PAID'"
            icon="mdi:close-circle"
            size="xs"
            color="error"
            variant="solid"
            :loading="rejectingTxId === transaction.id"
            @click="openRejectModal(transaction.id)"
          >
            Tolak Pesanan
          </UButton>
        </div>
      </div>
    </div>

    <!-- Estimasi Pengiriman (IN_PROGRESS) -->
    <div
      v-if="transaction?.status === 'IN_PROGRESS'"
      class="mt-4 w-full p-3 rounded-lg overflow-hidden border"
      :class="isDeliveryExpired ? 'bg-red-50 border-red-300' : 'bg-primary-50 border-primary-200'"
    >
      <div class="flex flex-col items-center gap-2 text-center py-1">
        <div class="flex items-center gap-2">
          <UIcon
            name="mdi:truck-delivery-outline"
            class="size-5"
            :class="isDeliveryExpired ? 'text-red-500' : 'text-primary-500'"
          />
          <span class="font-semibold" :class="isDeliveryExpired ? 'text-red-600' : 'text-primary-600'">
            {{ isDeliveryExpired ? 'Estimasi Pengiriman Terlewat!' : 'Batas Waktu Pengiriman' }}
          </span>
        </div>
        <div v-if="!isDeliveryExpired" class="text-4xl font-mono font-bold tracking-widest text-primary-600">
          {{ deliveryCountdownDisplay }}
        </div>
        <p class="text-sm" :class="isDeliveryExpired ? 'text-red-500' : 'text-primary-500'">
          {{ isDeliveryExpired
            ? 'Segera kirimkan pesanan dan hubungi pembeli.'
            : `Kirim sebelum ${deliveryDeadlineDisplay} · estimasi ${transaction?.product?.delivery_days ?? '-'} hari`
          }}
        </p>
      </div>
    </div>

    <!-- COUNTDOWN Auto Complete - Menunggu Konfirmasi Pembeli (delivered_at + 24 jam) -->
    <div
      v-if="transaction?.status === 'DELIVERED'"
      class="mt-4 w-full p-3 rounded-lg overflow-hidden border"
      :class="isDeliveredExpired ? 'bg-red-50 border-red-300' : 'bg-green-50 border-green-200'"
    >
      <div class="flex flex-col items-center gap-2 text-center py-1">
        <div class="flex items-center gap-2">
          <UIcon
            name="mdi:package-check"
            class="size-5"
            :class="isDeliveredExpired ? 'text-red-500' : 'text-green-500'"
          />
          <span class="font-semibold" :class="isDeliveredExpired ? 'text-red-600' : 'text-green-700'">
            {{ isDeliveredExpired ? 'Batas Waktu Habis!' : 'Menunggu Konfirmasi Pembeli' }}
          </span>
        </div>
        <div v-if="!isDeliveredExpired" class="text-4xl font-mono font-bold tracking-widest text-green-700">
          {{ deliveredCountdownDisplay }}
        </div>
        <p class="text-sm" :class="isDeliveredExpired ? 'text-red-500' : 'text-green-600'">
          {{ isDeliveredExpired
            ? 'Batas waktu habis — pesanan akan diselesaikan otomatis oleh sistem.'
            : 'Pembeli memiliki waktu 24 jam untuk mengkonfirmasi penerimaan pesanan.'
          }}
        </p>
      </div>
    </div>

    <!-- Ajukan Pembatalan Pesanan -->
    <div class="mt-4  w-full bg-yellow-100 p-2 rounded-lg overflow-hidden" v-if="transaction?.status === 'CANCEL_REQUEST'">
      <div class="flex flex-col gap-2 text-center">
        <div>
          <h1 class="text-lg">Pembeli Mengajukan Pembatalan!</h1>
        </div>
        <div>
          <p class="text-sm">{{ transaction?.tx_description ?? "Tidak ada alasan pembatalan" }}</p>
        </div>
        <div class="flex gap-4 justify-center">
          <UButton
            icon="mdi:close-circle"
            size="lg"
            color="error"
            variant="solid"
            @click="handleRejectCancelRequest"
            :loading="isSubmitting"
          >
            Tolak Pembatalan
          </UButton>   
          <UButton
            icon="mdi:check-circle"
            size="lg"
            color="success"
            variant="solid"
            @click="handleAcceptCancelRequest"
            :loading="isSubmitting"
          >
            Setujui Pembatalan
          </UButton>        
        </div>
      </div>
    </div>

    <!-- COUNTDOWN Cancel Request (cancel_requested_at + 24 jam) -->
    <div
      v-if="transaction?.status === 'CANCEL_REQUEST'"
      class="mt-4 w-full p-3 rounded-lg overflow-hidden border"
      :class="isCancelRequestExpired ? 'bg-red-50 border-red-300' : 'bg-orange-50 border-orange-200'"
    >
      <div class="flex flex-col items-center gap-2 text-center py-1">
        <div class="flex items-center gap-2">
          <UIcon
            name="mdi:clock-alert-outline"
            class="size-5"
            :class="isCancelRequestExpired ? 'text-red-500' : 'text-orange-500'"
          />
          <span class="font-semibold" :class="isCancelRequestExpired ? 'text-red-600' : 'text-orange-600'">
            {{ isCancelRequestExpired ? 'Batas Waktu Habis!' : 'Batas Waktu Pembatalan Otomatis' }}
          </span>
        </div>
        <div v-if="!isCancelRequestExpired" class="text-4xl font-mono font-bold tracking-widest text-orange-600">
          {{ cancelRequestCountdownDisplay }}
        </div>
        <p class="text-sm" :class="isCancelRequestExpired ? 'text-red-500' : 'text-orange-500'">
          {{ isCancelRequestExpired
            ? 'Transaksi akan dibatalkan otomatis oleh sistem.'
            : 'Jika tidak ada respons, sistem akan memproses pembatalan otomatis.'
          }}
        </p>
      </div>
    </div>

    <!-- Penangguhan Pesanan -->
    <div class="mt-4  w-full bg-red-200 p-2 rounded-lg overflow-hidden" v-if="transaction?.status === 'ARBITRAGE'">
      <div class="flex flex-col gap-2 text-center">
        <div>
          <!-- arbitrase bisa dibuka pembeli atau penjual; pihaknya disebut di tx_description (F-83) -->
          <h1 class="text-lg">Penangguhan Diajukan ke Admin!</h1>
          <AppSlaNote prefix="Keputusan arbitrase oleh CS:" class="justify-center text-gray-700" />
        </div>
        <div>
          <p class="text-sm">{{ transaction?.tx_description ?? "Tidak ada alasan pembatalan" }}</p>
        </div>
        <div>
          <UBadge class="text-sm" color="error">Admin segera melakukan review !</UBadge>
        </div>
      </div>
    </div>

    <!-- REJECT: Pembeli menolak + countdown 24 jam untuk seller merespon -->
    <div v-if="transaction?.status === 'REJECT'" class="mt-4 flex flex-col gap-3">
      <div class="w-full bg-red-100 p-2 rounded-lg overflow-hidden">
        <div class="flex flex-col gap-4 text-center">
          <div>
            <h1>Pembeli menolak pesanan!</h1>
          </div>
          <div>
            <p class="text-gray-600">{{ transaction?.tx_description ?? "Tidak ada alasan penolakan" }}</p>
          </div>
        </div>
      </div>

      <div
        class="w-full p-3 rounded-lg overflow-hidden border"
        :class="isRejectExpired ? 'bg-red-50 border-red-300' : 'bg-orange-50 border-orange-200'"
      >
        <div class="flex flex-col items-center gap-2 text-center py-1">
          <div class="flex items-center gap-2">
            <UIcon
              name="mdi:clock-alert-outline"
              class="size-5"
              :class="isRejectExpired ? 'text-red-500' : 'text-orange-500'"
            />
            <span class="font-semibold" :class="isRejectExpired ? 'text-red-600' : 'text-orange-600'">
              {{ isRejectExpired ? 'Batas Waktu Respon Habis!' : 'Batas Waktu Merespon Penolakan' }}
            </span>
          </div>
          <div v-if="!isRejectExpired" class="text-4xl font-mono font-bold tracking-widest text-orange-600">
            {{ rejectCountdownDisplay }}
          </div>
          <p class="text-sm" :class="isRejectExpired ? 'text-red-500' : 'text-orange-500'">
            {{ isRejectExpired
              ? 'Transaksi akan diproses pembatalan otomatis oleh sistem.'
              : 'Kirim ulang orderan atau hubungi pembeli, jika tidak mengirim orderan ulang maka sistem akan memproses pembatalan otomatis.'
            }}
          </p>
        </div>
      </div>
    </div>

    <div class="mt-4 w-full bg-red-100 p-2 rounded-lg overflow-hidden" v-if="transaction?.status === 'REJECTED'">
      <div class="flex flex-col gap-4 text-center">
        <div>
          <h1>Pesanan Dibatalkan!</h1>
        </div>
        <div>
          <p class="text-gray-600">{{ transaction?.tx_description ?? "Tidak ada catatan"}} </p>
        </div>
      </div>
    </div>

    <!-- Pengiriman Pesanan -->
    <div class="mt-4 w-full bg-green-100 p-2 rounded-lg overflow-hidden" v-if="fileOrders && fileOrders.total_elements > 0">
      <div class="flex flex-col gap-3">
        <div class="text-center font-medium">
          <h1>Order sudah dikirim penjual!</h1>
        </div>

        <div v-if="pendingFileOrders" class="text-center py-2">
          <AppLoadingSkeleton />
        </div>

        <div v-else class="flex flex-col gap-2">
          <div
            v-for="fileOrder in fileOrders.content"
            :key="fileOrder.id"
            class="flex flex-col items-stretch gap-3 bg-white rounded-lg p-3"
          >
            <div class="flex flex-col gap-1 text-sm text-gray-600 text-left flex-1 min-w-0">
              <AppAccountMessage :message="fileOrder.message" :file="fileOrder.file" fallback="Download filenya dibawah ini ya" />
              <span class="text-xs text-gray-400">{{ dayjs(fileOrder.created_at).format('D MMM YYYY HH:mm') }}</span>
            </div>
          </div>
        </div>

        <div v-if="fileOrders.total_pages > 1" class="flex justify-center pt-1">
          <UPagination
            :page="fileOrderPage + 1"
            :total="fileOrders.total_elements"
            :items-per-page="fileOrderSize"
            :sibling-count="1"
            @update:page="(p: number) => { fileOrderPage = p - 1 }"
          />
        </div>
      </div>
    </div>

    <!-- Refund Pesanan -->
    <div class="mt-4  w-full bg-red-200 p-2 rounded-lg overflow-hidden" v-if="transaction?.status === 'REFUNDED'">
      <div class="flex flex-col gap-2 text-center">
        <div>
          <h1 class="text-lg">Pesanan Direfund!</h1>
        </div>
        <div>
          <p class="text-sm">{{ transaction?.tx_description ?? "Tidak ada alasan pembatalan" }}</p>
        </div>
        <div>
          <UBadge class="text-sm" color="error">Dana dikembalikan kepada pembeli !</UBadge>
        </div>
      </div>
    </div>

    <!-- COUNTDOWN Kliring Dana (done_at + 24 jam) -->
    <div
      v-if="transaction?.status === 'DONE'"
      class="mt-4 w-full p-3 rounded-lg overflow-hidden border"
      :class="isKliringExpired ? 'bg-green-50 border-green-300' : 'bg-primary-50 border-primary-200'"
    >
      <div class="flex flex-col items-center gap-2 text-center py-1">
        <div class="flex items-center gap-2">
          <UIcon
            name="mdi:bank-transfer"
            class="size-5"
            :class="isKliringExpired ? 'text-green-600' : 'text-primary-500'"
          />
          <span class="font-semibold" :class="isKliringExpired ? 'text-green-700' : 'text-primary-700'">
            {{ isKliringExpired ? 'Dana Siap Dicairkan!' : 'Proses Kliring Dana' }}
          </span>
        </div>
        <div v-if="!isKliringExpired" class="text-4xl font-mono font-bold tracking-widest text-primary-600">
          {{ kliringCountdownDisplay }}
        </div>
        <p class="text-sm" :class="isKliringExpired ? 'text-green-600' : 'text-primary-500'">
          {{ isKliringExpired
            ? 'Masa kliring selesai. Dana akan segera masuk ke saldo Anda.'
            : 'Dana sedang dalam masa kliring sebelum masuk ke saldo Anda.'
          }}
        </p>
      </div>
    </div>

    <!-- Pengiriman Garansi -->
    <div class="mt-4 w-full bg-yellow-50 border border-yellow-300 p-2 rounded-lg overflow-hidden" v-if="guarantee?.discussions?.length">
      <div class="flex flex-col gap-3">
        <div class="text-center font-medium flex items-center justify-center gap-2">
          <UIcon name="material-symbols:shield" class="size-5 text-yellow-600" />
          <span>Akun garansi sudah dikirim penjual!</span>
        </div>
        <div class="flex flex-col items-stretch gap-3 bg-white rounded-lg p-3">
          <div class="flex flex-col gap-1 text-sm text-gray-600 text-left flex-1 min-w-0">
            <AppAccountMessage :message="guarantee.discussions[0].message" :file="guarantee.discussions[0].file" file-color="warning" fallback="Download file akun garansi dibawah ini" title="Detail Akun Garansi" />
            <span class="text-xs text-gray-400">{{ dayjs(guarantee.discussions[0].created_at).format('D MMM YYYY HH:mm') }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- REVIEW + RATING -->
    <div class="mt-4  w-full bg-gray-100 p-2 rounded-lg overflow-hidden" v-if="transaction?.status === 'DONE' || transaction?.status === 'COMPLETE'">
      <div class="flex flex-col gap-4 text-center">
        <div>
          <h1>Berikan Penilaian Anda Mengenai Transaksi Ini!</h1>
        </div>
        <USeparator />
        <div class="flex flex-col gap-4 justify-center">
          <div v-for="review in reviews" :key="review.id">
            <UBadge
              size="lg"
              color="primary"
              :label="review.user_type === 'SELLER' ? 'Penilaian Penjual' : 'Penilaian Pembeli'"
              />
            <div class="flex gap-2 justify-center my-2">
              <div>
                <span v-for="n in review.rating" :key="n">⭐</span>
              </div>
              <p class="text-gray-600">{{ review.comment ?? "Pembeli belum memberikan penilaian."}} </p>
            </div>
            <USeparator />
          </div>
        </div>

        <!-- Form review baru, hanya muncul jika belum ada review sama sekali -->
        <div v-if="reviews[0]?.user_type !== 'SELLER' && reviews[1]?.user_type !== 'SELLER'">
          <div class="flex flex-col gap-1 justify-center items-center">
            Pilih Rating Kamu:
            <USelect v-model="reviewRequest.rating" :items="selectRating" class="w-1/2"/>
          </div>
          
          <div class="flex flex-col gap-1 justify-center items-center">
            Penilaian Kamu:
            <UTextarea v-model="reviewRequest.comment" class="w-4/5"/>
          </div>
          <div class="flex flex-col gap-1 justify-center items-center">
            <UButton class="mt-2" icon="mdi:star" color="primary" variant="soft" size="lg" @click="handleReviewSubmit" :loading="isSubmitting">Kirim Penilaian</UButton>
          </div>
        </div>

        <!-- Form ubah penilaian: hanya selama batas ubah (`editable_until` dari BE, 30 hari sejak ditulis) -->
        <div v-if="myReview && isReviewEditable(myReview)">
          <div class="flex flex-col gap-1 justify-center items-center">
            Ubah Rating Kamu:
            <USelect v-model="reviewRequest.rating" :items="selectRating" class="w-1/2"/>
          </div>
          
          <div class="flex flex-col gap-1 justify-center items-center">
            Penilaian Kamu:
            <UTextarea v-model="reviewRequest.comment" class="w-4/5"/>
          </div>
          <div class="flex flex-col gap-1 justify-center items-center">
            <UButton class="mt-2" icon="mdi:star" color="primary" variant="soft" size="lg" @click="handleReviewUpdate" :loading="isSubmitting">Edit Penilaian</UButton>
          </div>
        </div>
        <p v-else-if="myReview" data-testid="review-edit-closed" class="text-center text-sm text-gray-500">
          Penilaian tidak bisa diubah lagi: batas ubah berakhir {{ dayjs(myReview.editable_until).format('D MMM YYYY HH:mm') }}.
        </p>
      </div>
    </div>

    <div class="mt-4  w-full bg-gray-100 p-2 rounded-lg overflow-hidden">
      <div class="flex flex-col gap-4">
        <div class="text-center font-medium">
          <h1>Diskusi Penjual dan Pembeli</h1>
        </div>
        <div>

          <UAlert
            v-if="errorOrderDiscussion"
            title="Gagal memuat diskusi"
            :description="errorOrderDiscussion.message"
            icon="mdi:alert-circle"
            color="error"
          />

          <div v-else-if="!orderDiscussions?.content?.length" class="text-center text-gray-600">
            <UCard>
              <div class="flex flex-col gap-2 items-center justify-center p-4">
                <UIcon name="mdi:message-text-outline" class="size-6 text-gray-400" />
                <!-- EP08-07: diskusi dihapus BE 2 tahun setelah pesanan dan garansi berakhir (Kebijakan Privasi §4) -->
                <p v-if="transaction?.discussion_purged_at" data-testid="discussion-purged">Diskusi pesanan ini sudah dihapus sesuai masa simpan data (Kebijakan Privasi) pada {{ dayjs(transaction.discussion_purged_at).format('D MMM YYYY') }}.</p>
                <p v-else>Belum ada diskusi antara pembeli dan penjual</p>
              </div>
            </UCard>
          </div>

          <div v-for="orderDiscussion in orderDiscussions?.content" :key="orderDiscussion.id">
            <!-- BUYER -->
            <div v-if="orderDiscussion.sender_role === 'BUYER'" class="flex flex-col gap-2 w-full bg-gray-200 p-2 border-t border-gray-300">  <!-- for looping discussion items -->
              <div class="flex flex-row gap-2 ">
                <div>
                  <UAvatar
                  :src="getImageUrl(transaction?.buyer_avatar_url)"
                  :alt="orderDiscussion.username"
                  size="xs"
                />
                </div>
                <div class="flex flex-col gap-1 flex-grow">
                  <div class="font-medium">{{ orderDiscussion.username }}</div>
                  <!-- <div><UBadge>Badge</UBadge></div> -->
                  <div class="text-gray-600 whitespace-pre-wrap break-words">{{ orderDiscussion.message }}</div>
                  <div v-if="orderDiscussion.file" class="flex flex-row items-center gap-1"> <!-- File yang sudah diupload, klik untuk download -->
                    <a v-if="isImage(orderDiscussion.file.format)" href="#" @click.prevent="openSignedFile(orderDiscussion.file.url, orderDiscussion.file.ori_name)">
                      <NuxtImg :src="getImageUrl(orderDiscussion.file.url)" width="100" height="100" />
                    </a>
                    <div v-else>
                      <UButton icon="mdi:download" color="primary" variant="soft" size="xs" :title="orderDiscussion.file?.ori_name" @click="openSignedFile(orderDiscussion.file?.url, orderDiscussion.file?.ori_name)">{{ orderDiscussion.discussion_type !== DiscussionType.MESSAGE ? 'DOWNLOAD ALL ITEM' : orderDiscussion.file?.ori_name }}</UButton>
                    </div>
                  </div>
                </div>
                <div>
                  <div class="ml-auto flex-none">   
                    <div class="font-medium text-sm text-gray-500 px-2 whitespace-nowrap" :title="orderDiscussion.created_at">{{ dayjs(orderDiscussion.created_at).format('D MMM YYYY HH:mm') }}</div>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="orderDiscussion.sender_role === 'SELLER'" class="flex flex-col gap-2 w-full bg-primary-100 p-2 border-t border-gray-300">  <!-- for looping discussion items -->
              <div class="flex flex-row gap-2 ">
                <div>
                  <UAvatar
                  :src="getImageUrl(transaction?.product.merchant_logo)"
                  :alt="transaction?.product.merchant_name"
                  size="xs"
                />
                </div>
                <div class="flex flex-col gap-1 flex-grow">
                  <div class="font-medium">{{ transaction?.product.merchant_name }} <UBadge>PENJUAL</UBadge></div>
                  <template  v-if="orderDiscussion.discussion_type !== DiscussionType.MESSAGE">
                    <UBadge v-if="orderDiscussion.discussion_type === DiscussionType.ORDER_DELIVERY" class="max-w-44">Penjual Mengirim Pesanan</UBadge>
                    <UBadge v-else-if="orderDiscussion.discussion_type === DiscussionType.GUARANTEE" color="warning" class="max-w-44">Penjual Mengirim Garansi</UBadge>
                    <UBadge v-else-if="orderDiscussion.discussion_type === DiscussionType.AUTO_DELIVERY" class="max-w-44">Otomatis Kirim Akun</UBadge>
                    <UBadge v-else-if="orderDiscussion.discussion_type === DiscussionType.STOCK_DELIVERY" class="max-w-44">Otomatis Kirim Akun (Stocking)</UBadge>
                  </template>
                  <AppAccountMessage v-if="orderDiscussion.discussion_type !== DiscussionType.MESSAGE" :message="orderDiscussion.message" :file="orderDiscussion.file" />
                  <div v-else class="text-gray-600 whitespace-pre-wrap break-words">{{ orderDiscussion.message }}</div>
                  <div v-if="orderDiscussion.file && orderDiscussion.discussion_type === DiscussionType.MESSAGE" class="flex flex-row items-center gap-1"> <!-- File yang sudah diupload, klik untuk download -->
                    <div v-if="isImage(orderDiscussion.file.format)">
                      <NuxtImg :src="getImageUrl(orderDiscussion.file.url)" width="100" height="100" />
                    </div>
                    <div v-else>
                      <UButton icon="mdi:download" color="primary" variant="soft" size="xs" :title="orderDiscussion.file?.ori_name" @click="openSignedFile(orderDiscussion.file?.url, orderDiscussion.file?.ori_name)">{{ orderDiscussion.discussion_type !== DiscussionType.MESSAGE ? 'DOWNLOAD ALL ITEM' : orderDiscussion.file?.ori_name }}</UButton>
                    </div>
                  </div>
                </div>
                <div>
                  <div class="ml-auto flex-none">
                    <div class="font-medium text-sm text-gray-500 px-2 whitespace-nowrap" :title="orderDiscussion.created_at">{{ dayjs(orderDiscussion.created_at).format('D MMM YYYY HH:mm') }}</div>
                  </div>
                </div>
              </div>
              <USeparator />
            </div>

            <div v-if="orderDiscussion.sender_role === 'ADMIN' || orderDiscussion.sender_role === 'SUPER_ADMIN'" class="flex flex-col gap-2 w-full bg-yellow-100 p-2 border-t border-gray-300">  <!-- for looping discussion items -->
              <div class="flex flex-row gap-2 ">
                <div>
                  <UAvatar
                  :alt="orderDiscussion.username"
                  size="xs"
                />
                </div>
                <div class="flex flex-col gap-1 flex-grow">
                  <div class="font-medium">{{ orderDiscussion.username }} <UBadge>ADMIN</UBadge></div>
                  <template v-if="orderDiscussion.discussion_type !== DiscussionType.MESSAGE">
                    <UBadge v-if="orderDiscussion.discussion_type === DiscussionType.ORDER_DELIVERY" class="max-w-44">Penjual Mengirim Pesanan</UBadge>
                    <UBadge v-else-if="orderDiscussion.discussion_type === DiscussionType.GUARANTEE" color="warning" class="max-w-44">Penjual Mengirim Garansi</UBadge>
                    <UBadge v-else-if="orderDiscussion.discussion_type === DiscussionType.AUTO_DELIVERY" class="max-w-44">Otomatis Kirim Akun</UBadge>
                    <UBadge v-else-if="orderDiscussion.discussion_type === DiscussionType.STOCK_DELIVERY" class="max-w-44">Otomatis Kirim Akun (Stocking)</UBadge>
                  </template>
                  <AppAccountMessage v-if="orderDiscussion.discussion_type !== DiscussionType.MESSAGE" :message="orderDiscussion.message" :file="orderDiscussion.file" />
                  <div v-else class="text-gray-600 whitespace-pre-wrap break-words">{{ orderDiscussion.message }}</div>
                  <div v-if="orderDiscussion.file && orderDiscussion.discussion_type === DiscussionType.MESSAGE" class="flex flex-row items-center gap-1"> <!-- File yang sudah diupload, klik untuk download -->
                    <div v-if="isImage(orderDiscussion.file.format)">
                      <NuxtImg :src="getImageUrl(orderDiscussion.file.url)" width="100" height="100" />
                    </div>
                    <div v-else>
                      <UButton icon="mdi:download" color="primary" variant="soft" size="xs" :title="orderDiscussion.file?.ori_name" @click="openSignedFile(orderDiscussion.file?.url, orderDiscussion.file?.ori_name)">{{ orderDiscussion.discussion_type !== DiscussionType.MESSAGE ? 'DOWNLOAD ALL ITEM' : orderDiscussion.file?.ori_name }}</UButton>
                    </div>
                  </div>
                </div>
                <div>
                  <div class="ml-auto flex-none">   
                    <div class="font-medium text-sm text-gray-500 px-2 whitespace-nowrap" :title="orderDiscussion.created_at">{{ dayjs(orderDiscussion.created_at).format('D MMM YYYY HH:mm') }}</div>
                  </div>
                </div>
              </div>
              <USeparator />
            </div>

          </div>
          <div v-if="orderDiscussions && orderDiscussions.total_pages > 1" class="flex justify-center pt-3">
            <UPagination
              :page="discussionPage + 1"
              :total="orderDiscussions.total_elements"
              :items-per-page="discussionSize"
              :sibling-count="1"
              show-edges
              @update:page="(p:any) => { discussionPage = p - 1 }"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- F-104: BE menolak diskusi sebelum pembayaran diterima (409), untuk pembeli, penjual, maupun admin -->
    <p v-if="transaction?.status === 'UNPAID'" class="mt-4 w-full bg-gray-100 p-3 rounded-lg text-center text-sm text-gray-500">Diskusi pesanan dibuka setelah pembayaran diterima.</p>
    <div class="mt-4 w-full bg-gray-100 p-2 rounded-lg overflow-hidden " v-if="transaction?.status !== 'UNPAID' && transaction?.status !== 'COMPLETE' && transaction?.status !== 'REJECTED' && transaction?.status !== 'EXPIRED' && transaction?.status !== 'CANCELLED' && transaction?.status !== 'REFUNDED'">
      <div class="flex flex-col gap-4 text-center">
        <div>
          <h1 class="font-medium">Kirim Pesan / Orderan</h1>
        </div>
        <div class="flex flex-col gap-2"> 
          <UTextarea v-model="discussionMessage" class="w-full" placeholder="Tulis pesan disini..." />
          <UFileUpload v-model="fileDiscussion" label="Drop your file here" class="w-48 min-h-24" />
        </div>
        <div class="flex flex-row gap-2 justify-center items-center">
          <UButton icon="mdi:send" color="primary" variant="solid" size="md" @click="submitDiscussion(DiscussionType.MESSAGE)" :loading="isSubmitting">Kirim Pesan</UButton>
          <UButton v-if="showSendOrderButton" icon="mdi:send" color="success" variant="solid" size="md" @click="isConfirmSendOrderModal = true" :loading="isSubmitting">Kirim Orderan</UButton>
        </div>
      </div>
    </div>
  </section>
  </ClientOnly>

  <RejectTxModal
    v-model="isRejectingTxModal"
    :loading="rejectingTxId === selectedTxId"
    :error="rejectTxError"
    @submit="handeRejectTxSubmit"
  />

  <RequestArbitrageModal
    v-model="isArbitrageRequestModal"
    :error="arbitrageRequestError"
    @submit="handleArbitrageRequest"
    :loading="isSubmitting"
  />

  <ConfirmDialog
    v-model="isConfirmSendOrderModal"
    title="Konfirmasi Kirim Orderan"
    description="Pastikan file dan pesan sudah benar. Setelah orderan dikirim, status transaksi akan berubah menjadi DELIVERED. Lanjutkan?"
    confirm-label="Ya, Kirim Orderan"
    cancel-label="Batal"
    :loading="isSubmitting"
    @submit="() => { isConfirmSendOrderModal = false; submitDiscussion(DiscussionType.ORDER_DELIVERY) }"
  />

  <UModal v-model:open="isGuaranteeRejectModal" title="Tolak Klaim Garansi">
    <template #body>
      <div class="p-2 space-y-3">
        <p class="text-sm text-gray-500">Jelaskan alasan penolakan agar pembeli memahami keputusan Anda.</p>
        <label class="text-sm font-medium">Alasan Penolakan <span class="text-red-500">*</span></label>
        <UTextarea v-model="guaranteeRejectReason" placeholder="Contoh: Produk tidak memiliki garansi untuk kerusakan ini..." :rows="4" />
        <p v-if="guaranteeRejectError" class="text-sm text-red-500">{{ guaranteeRejectError }}</p>
        <div class="flex justify-end gap-2 pt-1">
          <UButton size="sm" variant="ghost" @click="isGuaranteeRejectModal = false">Batal</UButton>
          <UButton size="sm" color="error" :loading="isGuaranteeSubmitting" :disabled="guaranteeRejectReason.trim().length < 10" @click="handleGuaranteeReject">
            Tolak Klaim
          </UButton>
        </div>
      </div>
    </template>
  </UModal>

  <UModal v-model:open="isSendGuaranteeModal" title="Kirim Garansi ke Pembeli">
    <template #body>
      <div class="p-2 space-y-3">
        <p class="text-sm text-gray-500">Kirim akun pengganti atau file garansi. Klaim otomatis selesai setelah dikirim.</p>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium">Catatan / Deskripsi <span class="text-red-500">*</span></label>
          <UTextarea v-model="guaranteeSendDescription" placeholder="Contoh: Username: abc123, Password: xxxxxx. Segera ganti password setelah login." :rows="4" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium">File Akun (opsional)</label>
          <UFileUpload v-model="guaranteeSendFile" label="Upload file akun garansi" class="w-48 min-h-16" />
        </div>
        <p v-if="guaranteeSendError" class="text-sm text-red-500">{{ guaranteeSendError }}</p>
        <div class="flex justify-end gap-2 pt-1">
          <UButton size="sm" variant="ghost" @click="isSendGuaranteeModal = false">Batal</UButton>
          <UButton size="sm" color="warning" icon="mdi:send" :loading="isGuaranteeSubmitting" :disabled="!guaranteeSendDescription.trim()" @click="handleSendGuarantee">
            Kirim Garansi
          </UButton>
        </div>
      </div>
    </template>
  </UModal>

  <ChatModalSeller
    v-model="isChatOpen"
    :transaction="transaction"
    :buyer-id="transaction?.buyer_id ? Number(transaction.buyer_id) : null"
    :merchant-id="transaction?.product.merchant_id"
  />

</template>

<script setup lang="ts">

  definePageMeta({
    layout: "seller",
    label: "Orders",
    // middleware: ["auth", "seller-only"] // opsional kalau mau validasi role
  })

  import { NuxtImg, UTextarea } from '#components'
  import type { SelectItem } from '@nuxt/ui'
  import dayjs from 'dayjs'
  import TransactionStatusBadge from '~/components/app/TransactionStatusBadge.vue'
  import ChatModalSeller from '~/components/form/ChatModalSeller.vue'
  import ConfirmDialog from '~/components/form/ConfirmDialog.vue'
  import RejectTxModal from '~/components/form/RejectTxModal.vue'
import RequestArbitrageModal from '~/components/form/RequestArbitrageModal.vue'
  import { useGuaranteeApi } from '~/composables/api/guarantee'
  import { useOrderDiscussionApi } from '~/composables/api/order-discussion'
  import { useReviewApi } from '~/composables/api/review'
  import { useTransactionApi } from '~/composables/api/transaction'
  import type { GuaranteeResponse, GuaranteeStatus } from '~/types/guarantee/GuaranteeResponse'
  import { DiscussionType } from '~/types/order-discussion/DiscussionType'
  import type { OrderDiscussionResponse } from '~/types/order-discussion/OrderDiscussionResponse'
  import type { PageResponse } from '~/types/PageResponse'
  import type { ReviewRequest } from '~/types/review/ReviewRequest'
  import type { ReviewResponse } from '~/types/review/ReviewResponse'
  import type { TransactionResponse } from '~/types/TransactionResponse'

  // Ambil API function
  const { fetchTransactionById, fetchTxSeller, fetchConfirmTx, fetchRejectTx, fetchRejectCancelRequest, fetchAcceptCancelRequest, fetchArbitrageRequest } = useTransactionApi()
  const { fetchCreateOrderDiscussion, fetchOrderDiscussionByTxId, fetchFileOrderByTxId } = useOrderDiscussionApi()
  const { fetchCreateReview,fetchReviewByTransaction,fetchUpdateReview } = useReviewApi()
  const { fetchGuaranteeByTransaction, fetchReviewGuarantee, fetchSendGuarantee } = useGuaranteeApi()

  // Ambil parameter route
  const route = useRoute()

  useHead({ title: `Pesanan #${route.params.id} — Seller Adsentral` })

  const toast = useToast()

  const selectRating = ref<SelectItem[]>(
  [
    {
      'value': 1,
      'label': '⭐ Sangat Buruk'
    },
    {
      'value': 2,
      'label': '⭐⭐Buruk'
    },
    {
      'value': 3,
      'label': '⭐⭐⭐ Biasa'
    },
    {
      'value': 4,
      'label': '⭐⭐⭐⭐ Bagus'
    },
    {
      'value': 5,
      'label': '⭐⭐⭐⭐⭐ Sangat Bagus'
    }
  ])

  // Reactive state
  const selectedTxId = ref<string | null>(null)
  const rejectingTxId  = ref<string | null>(null) //untuk fungsi loading button
  const isRejectingTxModal = ref<boolean>(false)
  const rejectTxError = ref<string | null>(null)
  const isArbitrageRequestModal = ref<boolean>(false)
  const arbitrageRequestError = ref<string | null>(null)
  const acceptingId = ref<string | null>(null) //untuk fungsi loading button
  const discussionMessage = ref<string>('')
  const isSubmitting = ref<boolean>(false)
  const fileDiscussion = ref<File | null>(null)
  const isConfirmSendOrderModal = ref(false)
  const isGuaranteeRejectModal = ref(false)
  const isGuaranteeSubmitting = ref(false)
  const guaranteeRejectReason = ref('')
  const guaranteeRejectError = ref<string | null>(null)
  const isSendGuaranteeModal = ref(false)
  const guaranteeSendDescription = ref('')
  const guaranteeSendFile = ref<File | null>(null)
  const guaranteeSendError = ref<string | null>(null)
  const isChatOpen = ref(false)
  const reviewRequest = ref<ReviewRequest>({
    transaction_id: route.params.id as string,
    rating: 5,
    comment: ''
  })

  // ✅ SSR SAFE FETCH NEW
  const { 
    data: transaction, 
    pending, 
    error:errorTransaction, 
    refresh:refreshTransaction } 
    = await useAsyncData<TransactionResponse>(
    `transaction-${route.params.id}`,
    () => fetchTransactionById(route.params.id as string),
    {
      server: false, // Hanya fetch di client
    }
  )
  // Pesanan toko lain / tidak ada: halaman error 403, bukan kerangka detail kosong (F-111)
  useNoAccessPage(errorTransaction)

  const discussionPage = ref(0)
  const discussionSize = ref(20)

  const {
    data: orderDiscussions,
    pending:pendingOrderDiscussion,
    error:errorOrderDiscussion,
    refresh:refreshOrderDiscussion }
    = useAsyncData<PageResponse<OrderDiscussionResponse>>(
    () => `order-discussion-${route.params.id}-${discussionPage.value}`,
    () => fetchOrderDiscussionByTxId(route.params.id as string, discussionPage.value, discussionSize.value),
    { watch: [discussionPage], server: false }
  )

  // ✅ SSR SAFE FETCH NEW
  const { 
    data: reviews, 
    pending:pendingReviews, 
    error:errorReviews, 
    refresh:refreshReviews } 
    = await useAsyncData<ReviewResponse[]>(
    `review-${route.params.id}`,
    () => fetchReviewByTransaction(route.params.id as string),
    {
      default: () => [],
      server: false, // Hanya fetch di client
    }
  )

  const myReview = computed(() => reviews.value?.find((r) => r.user_type === 'SELLER') ?? null)

  const fileOrderPage = ref(0)
  const fileOrderSize = ref(1)

  const {
    data: fileOrders,
    pending: pendingFileOrders,
    refresh: refreshFileOrders,
  } = useAsyncData<PageResponse<OrderDiscussionResponse>>(
    () => `file-orders-${route.params.id}-${fileOrderPage.value}`,
    () => fetchFileOrderByTxId(route.params.id as string, fileOrderPage.value, fileOrderSize.value),
    { watch: [fileOrderPage], server: false }
  )

  const { confirm, close: closeConfirm } = useConfirm()

  const handleConfirmOrder = async () => {
    if (acceptingId.value) return
    if (!(await confirm({
      title: 'Terima Pesanan?',
      message: 'Setelah diterima, pesanan wajib dikirim. Menolak pesanan setelah ini bisa dikenai penalty.',
      confirmText: 'Ya, Terima',
      confirmColor: 'primary',
    }))) return
    try {
      acceptingId.value = 'confirm'
      await fetchConfirmTx(route.params.id as string)
      useToast().add({
        title: 'Berhasil',
        description: 'Pesanan berhasil diterima',
        color: 'success'
      })
      refreshTransaction()
    } catch (err: any) {
      if (isStaleActionError(err)) refreshTransaction()
      console.error('Failed to confirm order:', err)
      useToast().add({ title: 'Gagal', description: err.message || 'Gagal menerima pesanan', color: 'error' })
    }finally {
      acceptingId.value = null //untuk fungsi loading button
      closeConfirm()
    }
  }

  const handeRejectTxSubmit = async (reason: string) => {
    if (!selectedTxId.value) return

    try {
      rejectingTxId.value = selectedTxId.value

      await fetchRejectTx(selectedTxId.value as string, reason)

      useToast().add({
        title: 'Berhasil',
        description: 'Pesanan berhasil ditolak',
        color: 'success'
      })

      isRejectingTxModal.value = false
      selectedTxId.value = null

      await refreshTransaction()

    } catch (err: any) {
      // Status sudah berubah: tutup modal seperti di halaman daftar (F-13)
      if (isStaleActionError(err)) {
        isRejectingTxModal.value = false
        selectedTxId.value = null
        refreshTransaction()
      }
      useToast().add({
        title: 'Gagal',
        description: err.message || 'Gagal menolak pesanan',
        color: 'error'
      })
    } finally {
      rejectingTxId.value = null
    }
  }

  const openRejectModal = (txId: string) => {
    selectedTxId.value = txId
    isRejectingTxModal.value = true
  }

  const handleRejectCancelRequest = async () => {
    if (!(await confirm({
      title: 'Tolak Pembatalan?',
      message: 'Pengajuan batal pembeli ditolak dan pesanan tetap harus diproses.',
      confirmText: 'Ya, Tolak',
      confirmColor: 'warning',
    }))) return
    try {
      isSubmitting.value = true
      await fetchRejectCancelRequest(route.params.id as string)
      toast.add({
        title: 'Berhasil',
        description: 'Permintaan pembatalan berhasil dibatalkan, transaksi akan dilanjutkan seperti semula',
        color: 'success'
      })
      await refreshTransaction()
    } catch (err: any) {
      if (isStaleActionError(err)) refreshTransaction()
      toast.add({
        title: 'Gagal',
        description: err.message || 'Gagal batalkan permintaan pembatalan',
        color: 'error'
      })
    }finally {
      isSubmitting.value = false
      closeConfirm()
    }
  }

  const handleAcceptCancelRequest = async () => {
    if (!(await confirm({
      title: 'Setujui Pembatalan?',
      message: 'Transaksi dibatalkan dan dana dikembalikan ke saldo pembeli. Tindakan ini tidak bisa dibatalkan.',
      confirmText: 'Ya, Setujui',
      confirmColor: 'error',
    }))) return
    try {
      isSubmitting.value = true
      await fetchAcceptCancelRequest(route.params.id as string)
      toast.add({
        title: 'Berhasil',
        description: 'Permintaan pembatalan berhasil diterima, transaksi akan dibatalkan',
        color: 'success'
      })
      await refreshTransaction()
    } catch (err: any) {
      if (isStaleActionError(err)) refreshTransaction()
      toast.add({
        title: 'Gagal',
        description: err.message || 'Gagal menerima permintaan pembatalan',
        color: 'error'
      })
    }finally {
      isSubmitting.value = false
      closeConfirm()
    }
  }

  const submitDiscussion = async (discussionType: DiscussionType = DiscussionType.MESSAGE) => {
    if (!discussionMessage.value.trim()) {
      toast.add({ title: 'Pesan tidak boleh kosong', color: 'error', icon: 'material-symbols:error-outline' })
      return
    }

    try {
      isSubmitting.value = true

      const formData = new FormData()
      formData.append("transactionId", route.params.id as string)
      formData.append("message", discussionMessage.value)
      formData.append("discussionType", discussionType)
      if(fileDiscussion.value) formData.append("file", fileDiscussion.value)

      await fetchCreateOrderDiscussion(formData)

      toast.add({
        title: "Berhasil",
        description: discussionType === DiscussionType.ORDER_DELIVERY ? "Pesanan terkirim ke pembeli" : "Pesan terkirim",
        color: "success",
        icon: "material-symbols:check-circle-outline"
      })

      if(discussionType === DiscussionType.ORDER_DELIVERY) {
        await refreshTransaction()
        await refreshFileOrders()
      }

      discussionMessage.value = '' // reset textarea
      fileDiscussion.value = null // reset file input
      await refreshOrderDiscussion() // refreshTransaction transaction / discussion list
      // diskusi urut lama → baru: pesan baru ada di halaman terakhir
      const lastPage = Math.max(0, (orderDiscussions.value?.total_pages ?? 1) - 1)
      if (discussionPage.value !== lastPage) discussionPage.value = lastPage

    } catch (err:any) {
      console.error(err.message || err)
      toast.add({
        title: "Gagal mengirim pesan",
        description: err.message || "Kesalahan tidak terduga terjadi",
        color: "error",
        icon: "material-symbols:error-outline"
      })
    } finally {
      isSubmitting.value = false

    }
  }

  const handleArbitrageRequest = async (reason: string) => {
    try {
      isSubmitting.value = true
      await fetchArbitrageRequest(route.params.id as string, reason)
      toast.add({
        title: 'Berhasil',
        description: 'Penangguhan berhasil diajukan, silahkan tunggu respon admin',
        color: 'success'
      })
      await refreshTransaction()
    } catch (err: any) {
      if (isStaleActionError(err)) refreshTransaction()
      toast.add({
        title: 'Gagal',
        description: err.message || 'Gagal ajukan penangguhan',
        color: 'error'
      })
    }finally {
      isSubmitting.value = false
      isArbitrageRequestModal.value = false
    }
  }


const isImage = (format?: string) => {
  if (!format) return false
  return ['jpg', 'jpeg', 'png', 'webp'].includes(format.toLowerCase())
}

  const handleReviewSubmit = async() => {
    try {
      isSubmitting.value = true
      await fetchCreateReview(reviewRequest.value)
      
      toast.add({
        title: "Berhasil",
        description: "Penilaian terkirim",
        color: "success",
        icon: "material-symbols:check-circle-outline"
      })

      discussionMessage.value = '' // reset textarea
      await refreshReviews() // refresh transaction / discussion list

    } catch (err:any) {
      console.error(err)
      toast.add({
        title: "Gagal mengirim penilaian",
        description: err.message ||"Penilaian gagal terkirim",
        color: "error",
        icon: "material-symbols:check-circle-outline"
      })
    } finally {
      isSubmitting.value = false
    }
  }

  const handleReviewUpdate = async() => {
    try {
      isSubmitting.value = true
      await fetchUpdateReview(reviewRequest.value)
      
      toast.add({
        title: "Berhasil",
        description: "Penilaian terkirim",
        color: "success",
        icon: "material-symbols:check-circle-outline"
      })

      discussionMessage.value = '' // reset textarea
      await refreshReviews() // refresh transaction / discussion list

    } catch (err:any) {
      console.error(err)
      toast.add({
        title: "Gagal mengirim penilaian",
        description: err.message ||"Penilaian gagal terkirim",
        color: "error",
        icon: "material-symbols:check-circle-outline"
      })
    } finally {
      isSubmitting.value = false
    }
  }

  // ===== COUNTDOWN AUTO CANCEL =====
  const countdownSeconds = ref(0)
  let countdownTimer: ReturnType<typeof setInterval> | null = null

  const updateCountdown = () => {
    if (!transaction.value) return
    // expired_at null (transaksi lama) -> created_at + 24 jam, sama dengan scheduler BE (F-11)
    countdownSeconds.value = Math.max(0, getPaymentExpiry(transaction.value).diff(dayjs(), 'second'))
  }

  const countdownDisplay = computed(() => {
    const s = countdownSeconds.value
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const isCountdownExpired = computed(() => countdownSeconds.value <= 0)

  watch(
    () => transaction.value?.status,
    (status) => {
      if (status === 'UNPAID') {
        updateCountdown()
        if (!countdownTimer) {
          countdownTimer = setInterval(updateCountdown, 1000)
        }
      } else {
        if (countdownTimer) {
          clearInterval(countdownTimer)
          countdownTimer = null
        }
      }
    },
    { immediate: true }
  )

  onUnmounted(() => {
    if (countdownTimer) clearInterval(countdownTimer)
    if (confirmTimer) clearInterval(confirmTimer)
    if (deliveryTimer) clearInterval(deliveryTimer)
    if (deliveredTimer) clearInterval(deliveredTimer)
    if (rejectTimer) clearInterval(rejectTimer)
    if (kliringTimer) clearInterval(kliringTimer)
    if (cancelRequestTimer) clearInterval(cancelRequestTimer)
    if (guaranteeTimer) clearInterval(guaranteeTimer)
  })

  // ===== COUNTDOWN KONFIRMASI SELLER (paid_at + 24 jam) =====
  const confirmSeconds = ref(0)
  let confirmTimer: ReturnType<typeof setInterval> | null = null

  const updateConfirmCountdown = () => {
    if (!transaction.value?.paid_at) return
    confirmSeconds.value = Math.max(0, dayjs(transaction.value.paid_at).add(24, 'hour').diff(dayjs(), 'second'))
  }

  const confirmCountdownDisplay = computed(() => {
    const s = confirmSeconds.value
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const isConfirmExpired = computed(() => confirmSeconds.value <= 0)

  watch(
    () => transaction.value?.status,
    (status) => {
      if (status === 'PAID') {
        updateConfirmCountdown()
        if (!confirmTimer) {
          confirmTimer = setInterval(updateConfirmCountdown, 1000)
        }
      } else {
        if (confirmTimer) {
          clearInterval(confirmTimer)
          confirmTimer = null
        }
      }
    },
    { immediate: true }
  )

  // ===== COUNTDOWN ESTIMASI PENGIRIMAN (confirmed_at + delivery_days) =====
  const deliverySeconds = ref<number | null>(null)
  let deliveryTimer: ReturnType<typeof setInterval> | null = null

  const deliveryDeadline = computed(() => {
    const confirmedAt = transaction.value?.confirmed_at
    const deliveryDays = transaction.value?.product?.delivery_days
    if (!confirmedAt || !deliveryDays) return null
    return dayjs(confirmedAt).add(deliveryDays, 'day')
  })

  const deliveryDeadlineDisplay = computed(() => {
    return deliveryDeadline.value ? deliveryDeadline.value.format('D MMM YYYY HH:mm') : '-'
  })

  const updateDeliveryCountdown = () => {
    if (!deliveryDeadline.value) return
    deliverySeconds.value = Math.max(0, deliveryDeadline.value.diff(dayjs(), 'second'))
  }

  const deliveryCountdownDisplay = computed(() => {
    const s = deliverySeconds.value ?? 0
    const d = Math.floor(s / 86400)
    const h = Math.floor((s % 86400) / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    if (d > 0) return `${d}h ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  // null = belum diinisialisasi (data belum load), jadi jangan dianggap expired
  const isDeliveryExpired = computed(() => deliverySeconds.value !== null && deliverySeconds.value <= 0 && !!deliveryDeadline.value)

  const DELIVERY_ACTIVE_STATUSES = ['IN_PROGRESS', 'CONFIRMED', 'DELIVERED']

  watch(
    () => transaction.value?.status,
    (status) => {
      if (status && DELIVERY_ACTIVE_STATUSES.includes(status)) {
        updateDeliveryCountdown()
        if (!deliveryTimer) {
          deliveryTimer = setInterval(updateDeliveryCountdown, 1000)
        }
      } else {
        if (deliveryTimer) {
          clearInterval(deliveryTimer)
          deliveryTimer = null
        }
      }
    },
    { immediate: true }
  )

  // ===== COUNTDOWN AUTO COMPLETE (delivered_at + 24 jam) =====
  const deliveredSeconds = ref(0)
  let deliveredTimer: ReturnType<typeof setInterval> | null = null

  const updateDeliveredCountdown = () => {
    if (!transaction.value?.delivered_at) return
    deliveredSeconds.value = Math.max(0, dayjs(transaction.value.delivered_at).add(24, 'hour').diff(dayjs(), 'second'))
  }

  const deliveredCountdownDisplay = computed(() => {
    const s = deliveredSeconds.value
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const isDeliveredExpired = computed(() => deliveredSeconds.value <= 0)

  watch(
    () => transaction.value?.status,
    (status) => {
      if (status === 'DELIVERED') {
        updateDeliveredCountdown()
        if (!deliveredTimer) {
          deliveredTimer = setInterval(updateDeliveredCountdown, 1000)
        }
      } else {
        if (deliveredTimer) {
          clearInterval(deliveredTimer)
          deliveredTimer = null
        }
      }
    },
    { immediate: true }
  )

  // ===== COUNTDOWN RESPON PENOLAKAN (rejected_at + 24 jam) =====
  const rejectSeconds = ref(0)
  let rejectTimer: ReturnType<typeof setInterval> | null = null

  const updateRejectCountdown = () => {
    if (!transaction.value?.rejected_at) return
    rejectSeconds.value = Math.max(0, dayjs(transaction.value.rejected_at).add(24, 'hour').diff(dayjs(), 'second'))
  }

  const rejectCountdownDisplay = computed(() => {
    const s = rejectSeconds.value
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const isRejectExpired = computed(() => rejectSeconds.value <= 0)

  watch(
    () => transaction.value?.status,
    (status) => {
      if (status === 'REJECT') {
        updateRejectCountdown()
        if (!rejectTimer) {
          rejectTimer = setInterval(updateRejectCountdown, 1000)
        }
      } else {
        if (rejectTimer) {
          clearInterval(rejectTimer)
          rejectTimer = null
        }
      }
    },
    { immediate: true }
  )

  // ===== COUNTDOWN KLIRING DANA (done_at + 24 jam) =====
  const kliringSeconds = ref(0)
  let kliringTimer: ReturnType<typeof setInterval> | null = null

  const updateKliringCountdown = () => {
    if (!transaction.value?.done_at) return
    kliringSeconds.value = Math.max(0, dayjs(transaction.value.done_at).add(24, 'hour').diff(dayjs(), 'second'))
  }

  const kliringCountdownDisplay = computed(() => {
    const s = kliringSeconds.value
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const isKliringExpired = computed(() => kliringSeconds.value <= 0)

  watch(
    () => transaction.value?.status,
    (status) => {
      if (status === 'DONE') {
        updateKliringCountdown()
        if (!kliringTimer) {
          kliringTimer = setInterval(updateKliringCountdown, 1000)
        }
      } else {
        if (kliringTimer) {
          clearInterval(kliringTimer)
          kliringTimer = null
        }
      }
    },
    { immediate: true }
  )

  // ===== COUNTDOWN CANCEL REQUEST (cancel_requested_at + 24 jam) =====
  const cancelRequestSeconds = ref(0)
  let cancelRequestTimer: ReturnType<typeof setInterval> | null = null

  const updateCancelRequestCountdown = () => {
    // dasar timer BE: cancel_requested_at; pengajuan lama (sebelum kolom ada) memakai updated_at (EP04-04)
    const requestedAt = transaction.value?.cancel_requested_at ?? transaction.value?.updated_at
    if (!requestedAt) return
    cancelRequestSeconds.value = Math.max(0, dayjs(requestedAt).add(24, 'hour').diff(dayjs(), 'second'))
  }

  const cancelRequestCountdownDisplay = computed(() => {
    const s = cancelRequestSeconds.value
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const isCancelRequestExpired = computed(() => cancelRequestSeconds.value <= 0)

  watch(
    () => transaction.value?.status,
    (status) => {
      if (status === 'CANCEL_REQUEST') {
        updateCancelRequestCountdown()
        if (!cancelRequestTimer) {
          cancelRequestTimer = setInterval(updateCancelRequestCountdown, 1000)
        }
      } else {
        if (cancelRequestTimer) {
          clearInterval(cancelRequestTimer)
          cancelRequestTimer = null
        }
      }
    },
    { immediate: true }
  )

  const { data: guarantee, refresh: refreshGuarantee } = useAsyncData<GuaranteeResponse | null>(
    `guarantee-seller-${route.params.id}`,
    () => fetchGuaranteeByTransaction(route.params.id as string),
    { default: () => null, server: false }
  )

  // URL file pengiriman & garansi presigned (kedaluwarsa 1 jam): dimuat ulang otomatis sebelum dibuka bila basi
  const openSignedFile = provideSignedFileSource(
    () => Promise.all([refreshOrderDiscussion(), refreshFileOrders(), refreshGuarantee()]),
    () => [orderDiscussions.value, fileOrders.value, guarantee.value],
  )



  const guaranteeStatusLabel = (status: GuaranteeStatus): string => {
    const map: Record<GuaranteeStatus, string> = {
      IN_REVIEW: 'Sedang Ditinjau', REJECTED: 'Ditolak', IN_PROGRESS: 'Diproses', DONE: 'Selesai',
    }
    return map[status] ?? status
  }

  const guaranteeStatusColor = (status: GuaranteeStatus) => {
    const map: Record<GuaranteeStatus, 'warning' | 'error' | 'info' | 'success'> = {
      IN_REVIEW: 'warning', REJECTED: 'error', IN_PROGRESS: 'info', DONE: 'success',
    }
    return map[status] ?? 'warning'
  }

  // ===== COUNTDOWN GARANSI =====
  const guaranteeNow = ref(dayjs())
  let guaranteeTimer: ReturnType<typeof setInterval> | null = null

  watch(guarantee, (g) => {
    if (g?.status === 'IN_REVIEW' || g?.status === 'IN_PROGRESS') {
      guaranteeNow.value = dayjs()
      if (!guaranteeTimer) guaranteeTimer = setInterval(() => { guaranteeNow.value = dayjs() }, 1000)
    } else {
      if (guaranteeTimer) { clearInterval(guaranteeTimer); guaranteeTimer = null }
    }
  }, { immediate: true })

  const guaranteeCountdownSeconds = computed(() => {
    const g = guarantee.value
    if (!g) return 0
    const deadline = g.status === 'IN_REVIEW' ? g.review_deadline : g.status === 'IN_PROGRESS' ? g.progress_deadline : null
    if (!deadline) return 0
    return Math.max(0, dayjs(deadline).diff(guaranteeNow.value, 'second'))
  })

  const guaranteeCountdownDisplay = computed(() => {
    const s = guaranteeCountdownSeconds.value
    const d = Math.floor(s / 86400)
    const h = Math.floor((s % 86400) / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    if (d > 0) return `${d}h ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  })

  const isGuaranteeDeadlineExpired = computed(() => guaranteeCountdownSeconds.value <= 0)

  const refreshHandler = () => {
    refreshTransaction()
    refreshOrderDiscussion()
    refreshReviews()
    refreshFileOrders()
    refreshGuarantee()
  }

  async function handleGuaranteeAccept() {
    if (!guarantee.value?.id) return
    try {
      isGuaranteeSubmitting.value = true
      await fetchReviewGuarantee(guarantee.value.id, true)
      toast.add({ title: 'Berhasil', description: 'Klaim garansi diterima, silakan kirimkan akun garansi', color: 'success' })
      await refreshGuarantee()
    } catch (err: any) {
      toast.add({ title: 'Gagal', description: err.message || 'Gagal menerima klaim', color: 'error' })
    } finally {
      isGuaranteeSubmitting.value = false
    }
  }

  async function handleGuaranteeReject() {
    if (guaranteeRejectReason.value.trim().length < 10) {
      guaranteeRejectError.value = 'Alasan minimal 10 karakter'
      return
    }
    if (!guarantee.value?.id) return
    try {
      isGuaranteeSubmitting.value = true
      guaranteeRejectError.value = null
      await fetchReviewGuarantee(guarantee.value.id, false, guaranteeRejectReason.value.trim())
      toast.add({ title: 'Berhasil', description: 'Klaim garansi ditolak', color: 'success' })
      isGuaranteeRejectModal.value = false
      guaranteeRejectReason.value = ''
      await refreshGuarantee()
    } catch (err: any) {
      guaranteeRejectError.value = err.message || 'Gagal menolak klaim'
      toast.add({ title: 'Gagal', description: err.message || 'Gagal menolak klaim', color: 'error' })
    } finally {
      isGuaranteeSubmitting.value = false
    }
  }

  async function handleSendGuarantee() {
    if (!guaranteeSendDescription.value.trim()) { guaranteeSendError.value = 'Deskripsi wajib diisi'; return }
    if (!guarantee.value?.id) return
    try {
      isGuaranteeSubmitting.value = true
      guaranteeSendError.value = null
      const formData = new FormData()
      formData.append('sellerDescription', guaranteeSendDescription.value.trim())
      if (guaranteeSendFile.value) formData.append('file', guaranteeSendFile.value)
      await fetchSendGuarantee(guarantee.value.id, formData)
      toast.add({ title: 'Berhasil', description: 'Akun garansi berhasil dikirim ke pembeli', color: 'success' })
      isSendGuaranteeModal.value = false
      guaranteeSendDescription.value = ''
      guaranteeSendFile.value = null
      await refreshGuarantee()
    } catch (err: any) {
      guaranteeSendError.value = err.message || 'Gagal mengirim akun garansi'
      toast.add({ title: 'Gagal', description: err.message || 'Gagal mengirim akun garansi', color: 'error' })
    } finally {
      isGuaranteeSubmitting.value = false
    }
  }

  const showSendOrderButton = computed(() => {
    if (!transaction.value) return false
    const status = transaction.value.status
    // sama dengan whitelist BE deliverOrder (EP04-03): PAID boleh kirim langsung, REJECT kirim ulang, ARBITRAGE bukti tambahan
    return status === 'PAID' || status === 'IN_PROGRESS' || status === 'REJECT' || status === 'ARBITRAGE'
  })


</script>
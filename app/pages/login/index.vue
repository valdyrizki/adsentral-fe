<template>
  <div class="w-full">
    <div class="mx-auto  px-4 py-4 sm:px-6 sm:py-6 max-w-7xl lg:px-8">
      <div class="mx-auto w-full border rounded-2xl border-primary-200 bg-gray-100">
        <AppHeaderSection
          title="Login"
          description="Silahkan masuk dengan akun anda."
          icon="material-symbols:person"
        />
      </div>  

      <div class="mx-auto w-full border rounded-2xl border-primary-200 bg-gray-100 p-4 mt-4 flex justify-center">
        <FormLogin />
      </div>
      
      
    </div>
  </div>
</template>

<script lang="ts" setup>
  definePageMeta({
  layout: "default",
  label: "Masuk",
})
</script>
<script setup lang="js">
const currentTime = ref('')
const hourRotation = ref(0)
const minuteRotation = ref(0)
const secondRotation = ref(0)

const updateTime = () => {
  const now = new Date()
  const sydneyTime = new Date(
    now.toLocaleString('en-US', {
      timeZone: 'Australia/Sydney',
    })
  )

  const hours = sydneyTime.getHours()
  const minutes = sydneyTime.getMinutes()
  const seconds = sydneyTime.getSeconds()

  currentTime.value = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`

  // Calculate rotations (360 degrees / total units)
  secondRotation.value = (seconds / 60) * 360
  minuteRotation.value = ((minutes + seconds / 60) / 60) * 360
  hourRotation.value = ((hours % 12) / 12) * 360 + (minutes / 60) * 30
}

onMounted(() => {
  updateTime()
  setInterval(updateTime, 1000)
})
</script>

<template>
  <div class="clock">
    <div class="clock-face w-10">
      <svg viewBox="0 0 100 100" width="100" height="100" vector-effect="non-scaling-stroke">
        <!-- Clock circle -->
        <circle
          cx="50"
          cy="50"
          r="48"
          fill="none"
          stroke="currentColor"
          stroke-width="1"
          vector-effect="non-scaling-stroke"
        />

        <!-- Hour hand -->
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="30"
          stroke="currentColor"
          stroke-width="2"
          :style="{ transform: `rotate(${hourRotation}deg)`, transformOrigin: '50% 50%' }"
          vector-effect="non-scaling-stroke"
        />

        <!-- Minute hand -->
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="20"
          stroke="currentColor"
          stroke-width="1.5"
          :style="{ transform: `rotate(${minuteRotation}deg)`, transformOrigin: '50% 50%' }"
          vector-effect="non-scaling-stroke"
        />

        <!-- Second hand -->
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="15"
          stroke="currentColor"
          stroke-width="1"
          :style="{ transform: `rotate(${secondRotation}deg)`, transformOrigin: '50% 50%' }"
          opacity="0.6"
          vector-effect="non-scaling-stroke"
        />

        <!-- Center dot -->
        <circle cx="50" cy="50" r="2" fill="currentColor" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.clock {
  display: inline-block;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
}

.clock-face {
  display: inline-block;
}

.clock-face svg {
  display: block;
  height: auto;
  width: 100%;
}

.clock-face line {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
</style>

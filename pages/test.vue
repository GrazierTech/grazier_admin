<template>
  <div>
    <Bar :data="chartData" :options="chartOptions" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend
} from 'chart.js'

// register Chart.js components
ChartJS.register(BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend)

// --- dummy data for last six months ---
const chartData = ref({
  labels: ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
  datasets: [
    {
      label: 'Amount Paid ($)',
      data: [100, 200, 150, 300, 250, 400],
      // you can customize look here if you like:
      // backgroundColor: 'rgba(75, 192, 192, 0.5)',
      // borderColor: 'rgba(75, 192, 192, 1)',
      // borderWidth: 1
    }
  ]
})

// basic options
const chartOptions = ref({
  responsive: true,
  plugins: {
    legend: {
      position: 'top'
    },
    title: {
      display: true,
      text: 'Payments Over the Last Six Months'
    },
    tooltip: {
      callbacks: {
        label: context => `$${context.parsed.y.toFixed(2)}`
      }
    }
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        // show dollar sign
        callback: value => `$${value}`
      }
    }
  }
})
</script>

<style scoped>
/* optional: constrain max-width */
div {
  max-width: 600px;
  margin: auto;
}
</style>

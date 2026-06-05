import localFont from "next/font/local";

const sansFont = localFont({
  src: [
    {
      path: './Phonic-Light.woff2',
      weight: '300',
      style: 'normal',
      fontDisplay: 'swap',
    },
    {
      path: './Phonic-LightItalic.woff2',
      weight: '300',
      style: 'italic',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-Regular.woff2',
      weight: 'normal',
      style: 'normal',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-RegularItalic.woff2',
      weight: 'normal',
      style: 'italic',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-Medium.woff2',
      weight: '500',
      style: 'normal',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-MediumItalic.woff2',
      weight: '500',
      style: 'italic',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-Bold.woff2',
      weight: 'bold',
      style: 'normal',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-BoldItalic.woff2',
      weight: 'bold',
      style: 'italic',
      fontDisplay: 'swap'
    },
  ],
  variable: '--font-sans',
})

const monoFont = localFont({
  src: [
    {
      path: './Phonic-MonospacedLight.woff2',
      weight: '300',
      style: 'normal',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-MonospacedRegular.woff2',
      weight: 'normal',
      style: 'normal',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-MonospacedMedium.woff2',
      weight: '500',
      style: 'normal',
      fontDisplay: 'swap'
    },
    {
      path: './Phonic-MonospacedBold.woff2',
      weight: 'bold',
      style: 'normal',
      fontDisplay: 'swap'
    },
  ],
  variable: '--font-mono',
})

const fonts = {
  sans: sansFont,
  mono: monoFont,
}

export default fonts;
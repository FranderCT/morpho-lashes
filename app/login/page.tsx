import Image from "next/image"
import { LoginForm } from "@/components/login-form"

export default function Page() {
  return (
    <div className="flex min-h-svh w-full font-sans">
      <div className="flex w-full flex-col items-center justify-center gap-10 px-6 py-12 md:w-[52%] md:px-16 lg:w-[45%]">
        <div className="w-full max-w-sm">
          <LoginForm />
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-[#1b1512] md:flex md:w-[48%] lg:w-[55%]">
        <Image
          src="/login-bg.jpg"
          alt=""
          fill
          priority
          sizes="55vw"
          className="object-cover object-[50%_28%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1b1512] via-[#1b1512]/45 to-[#1b1512]/10" />
        <div className="absolute inset-0 bg-[#1b1512]/10" />

        <div className="relative z-10 flex flex-1 flex-col justify-between p-12 lg:p-16">
          <span className="font-[family-name:var(--font-display)] text-sm italic tracking-wide text-[#c9a06a]">
            Morpho
          </span>

          <div className="max-w-sm">
            <p className="font-[family-name:var(--font-display)] text-4xl leading-[1.15] text-[#f6efe6] lg:text-5xl">
              Cada mirada
              <br />
              es una firma.
            </p>
            <p className="mt-6 text-sm leading-relaxed text-[#f6efe6]/60">
              Accede a tu panel para gestionar citas, clientas y el día a día
              del estudio.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

"use client"
import useT from "@/hooks/useT"

/** Heading with one highlighted phrase. The wording around it differs per language, so it is split in three. */
const AuthTitle = ({ id }: { id: "login" | "register" | "forgot" | "reset" }) => {
    const t = useT()
    const pre = t(`auth.${id}.titlePre`)
    const post = t(`auth.${id}.titlePost`)
    return (
        <>
            {pre && <>{pre} </>}
            <span className="text-[#0866ff]">{t(`auth.${id}.titleHl`)}</span>
            {post && <> {post}</>}
        </>
    )
}

export default AuthTitle

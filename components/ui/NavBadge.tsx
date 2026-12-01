/** Small red counter on top of a nav icon (e.g. number of invites waiting for an answer). */
const NavBadge = ({ count }: { count: number }) => {
    if (count <= 0) return null
    return (
        <span
            aria-label={`${count} pending`}
            className="absolute end-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white"
        >
            {count > 9 ? "9+" : count}
        </span>
    )
}

export default NavBadge

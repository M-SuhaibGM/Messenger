import clsx from "clsx";
import Link from "next/link";
import NavBadge from "./NavBadge";

interface Props {
    href: string,
    label: string,
    icon: any,
    active?: boolean,
    badge?: number,
    onClick?: () => void
}
const DisktopItem = ({ href, label, icon: Icon, active, badge = 0, onClick }: Props) => {

    const handleClick = () => {
        if (onClick) {
            return onClick();
        }
    }
    return (
        <li onClick={handleClick}>
            <Link href={href}  className={clsx("group relative flex gap-x-3 rounded-md p-3 text-sm leading-6 font-semibold text-gray-500 hover:bg-gray-100 hover:text-black", active && 'bg-gray-100 text-black')}>
                <Icon className={`h-6 w-6 shrink-0 ${active && 'text-primary'}`} />
                <span  className="sr-only">{label}</span>
                <NavBadge count={badge} />
            </Link>

        </li>
    )
}

export default DisktopItem
/** A group needs at least this many people, counting the person who creates it. */
export const MIN_GROUP_SIZE = 2

/** Members you must pick besides yourself. */
export const MIN_OTHER_MEMBERS = MIN_GROUP_SIZE - 1

export const MAX_GROUP_NAME = 50

export const MAX_GROUP_DESCRIPTION = 200


/** The group's admins. Older groups have no list yet: the members named `Creater` are the admins (same rule as the server). */
export const isGroupAdmin = (group: { adminIds?: string[]; Creater: string | null; users: { id: string; name: string | null }[] }, userId: string) =>
    group.adminIds?.length
        ? group.adminIds.includes(userId)
        : group.users.some((u) => u.id === userId && !!group.Creater && u.name === group.Creater)

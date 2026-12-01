/** A group needs at least this many people, counting the person who creates it. */
export const MIN_GROUP_SIZE = 2

/** Members you must pick besides yourself. */
export const MIN_OTHER_MEMBERS = MIN_GROUP_SIZE - 1

export const MAX_GROUP_NAME = 50

export const MAX_GROUP_DESCRIPTION = 200


/** The group admin is its creator. Older groups have no `creatorId`: the member named `Creater` is the admin. */
export const isGroupAdmin = (group: { creatorId?: string | null; Creater: string | null }, user: { id: string; name: string | null }) =>
    group.creatorId ? group.creatorId === user.id : !!group.Creater && group.Creater === user.name

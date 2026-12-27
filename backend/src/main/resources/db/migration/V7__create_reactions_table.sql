create table reactions
(
    message_id UUID not null references messages (id) on delete cascade,
    user_id UUID not null references users (id) on delete cascade,
    type varchar(32) not null,

    primary key (message_id, user_id),
    constraint chk_reaction_type check (
        type in (
            'AGREE', 'DISAGREE', 'GOOD_POINT', 'CONVINCING', 'SOURCE_NEEDED',
            'QUESTIONABLE', 'OFF_TOPIC', 'LOVE', 'LAUGH', 'SURPRISED'
        )
    )
);

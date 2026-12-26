create table messages
(
    id UUID primary key,
    debate_id UUID not null,
    participant_id UUID not null,
    content varchar(500) not null,
    created_at TIMESTAMPTZ not null,

    foreign key (debate_id, participant_id) references debate_participants (debate_id, user_id) on delete cascade
);

create index messages_debate_created_at_idx
    on messages (debate_id, created_at, id);
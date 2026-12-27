package com.peithyra.api.debate.internal.adapters.persistence.jpa;

import com.peithyra.api.debate.internal.domain.ReactionType;
import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

@Entity
@Table(name = "reactions")
public class ReactionJpaEntity {
    @EmbeddedId
    private ReactionId id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ReactionType type;

    protected ReactionJpaEntity() {}
}

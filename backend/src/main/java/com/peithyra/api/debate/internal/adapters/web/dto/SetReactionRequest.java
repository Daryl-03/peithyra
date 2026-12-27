package com.peithyra.api.debate.internal.adapters.web.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.peithyra.api.debate.internal.domain.ReactionType;
import jakarta.validation.constraints.NotNull;

public record SetReactionRequest(@NotNull ReactionType type) {
    // Accept enum names only, never numeric ordinals.
    @JsonCreator
    public static SetReactionRequest fromJson(@JsonProperty("type") String type) {
        return new SetReactionRequest(type == null ? null : ReactionType.valueOf(type));
    }
}

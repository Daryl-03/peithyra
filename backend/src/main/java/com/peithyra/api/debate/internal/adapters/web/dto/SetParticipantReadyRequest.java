package com.peithyra.api.debate.internal.adapters.web.dto;

import jakarta.validation.constraints.NotNull;

public record SetParticipantReadyRequest(@NotNull Boolean ready) {
}

package com.peithyra.api.debate.internal.adapters.web;

import com.peithyra.api.debate.internal.adapters.web.dto.SendMessageRequest;
import com.peithyra.api.debate.internal.application.dto.MessageCursor;
import com.peithyra.api.debate.internal.application.dto.MessagePage;
import com.peithyra.api.debate.internal.application.port.in.GetMessageHistoryUseCase;
import com.peithyra.api.debate.internal.application.port.in.SendMessageUseCase;
import com.peithyra.api.identity.UserView;
import com.peithyra.api.identity.web.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/debates/{debateId}/messages")
public class DebateMessageController {

    private final GetMessageHistoryUseCase getMessageHistoryUseCase;
    private final SendMessageUseCase sendMessageUseCase;

    public DebateMessageController(GetMessageHistoryUseCase getMessageHistoryUseCase, SendMessageUseCase sendMessageUseCase) {
        this.getMessageHistoryUseCase = getMessageHistoryUseCase;
        this.sendMessageUseCase = sendMessageUseCase;
    }

    @PostMapping
    @ApiResponse(responseCode = "409", description = "Debate or intervention is not active")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void sendMessage(
            @PathVariable UUID debateId,
            @RequestBody @Valid SendMessageRequest request,
            @CurrentUser UserView currentUser
    ) {
        sendMessageUseCase.execute(request.content(), currentUser.id(), debateId);
    }

    @GetMapping
    @Operation(description = "Newest messages first. Pass both beforeCreatedAt and beforeId from nextCursor for older messages. A token enables personalized reactions.")
    public ResponseEntity<MessagePage> getMessageHistory(
            @PathVariable UUID debateId,
            @RequestParam(defaultValue = "30") @Min(1) @Max(GetMessageHistoryUseCase.MAX_PAGE_SIZE) int limit,
            @RequestParam(required = false) @Nullable Instant beforeCreatedAt,
            @RequestParam(required = false) @Nullable UUID beforeId,
            @CurrentUser(required = false) @Nullable UserView currentUser
    ) {
        var cursor = toMessageCursor(beforeCreatedAt, beforeId);
        var viewerId = currentUser == null ? null : currentUser.id();
        return ResponseEntity.ok(getMessageHistoryUseCase.execute(debateId, cursor, limit, viewerId));
    }

    private static @Nullable MessageCursor toMessageCursor(@Nullable Instant beforeCreatedAt, @Nullable UUID beforeId) {
        if (beforeCreatedAt == null && beforeId == null) {
            return null;
        }
        if (beforeCreatedAt == null || beforeId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Both beforeCreatedAt and beforeId must be provided together");
        }
        return new MessageCursor(beforeCreatedAt, beforeId);
    }
}

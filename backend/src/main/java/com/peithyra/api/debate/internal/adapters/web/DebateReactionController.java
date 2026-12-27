package com.peithyra.api.debate.internal.adapters.web;

import com.peithyra.api.debate.internal.adapters.web.dto.SetReactionRequest;
import com.peithyra.api.debate.internal.application.port.in.DeleteReactionUseCase;
import com.peithyra.api.debate.internal.application.port.in.SetReactionUseCase;
import com.peithyra.api.identity.UserView;
import com.peithyra.api.identity.web.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/debates/{debateId}/messages/{messageId}/reaction")
public class DebateReactionController {
    private final SetReactionUseCase setReaction;
    private final DeleteReactionUseCase deleteReaction;

    public DebateReactionController(SetReactionUseCase setReaction, DeleteReactionUseCase deleteReaction) {
        this.setReaction = setReaction;
        this.deleteReaction = deleteReaction;
    }

    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setReaction(
            @PathVariable UUID debateId,
            @PathVariable UUID messageId,
            @RequestBody @Valid SetReactionRequest request,
            @CurrentUser UserView currentUser
    ) {
        setReaction.execute(debateId, messageId, currentUser.id(), request.type());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReaction(
            @PathVariable UUID debateId,
            @PathVariable UUID messageId,
            @CurrentUser UserView currentUser
    ) {
        deleteReaction.execute(debateId, messageId, currentUser.id());
    }
}
